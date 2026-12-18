"""Run after npm run build. Uses a temporary browser profile and an offline subpath."""
import json
import os
import subprocess
import tempfile
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright, expect


class Silent(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def host():
    with tempfile.TemporaryDirectory() as root:
        target = Path(root) / "check-desk-react"
        target.symlink_to(Path(__file__).resolve().parents[1] / 'dist', target_is_directory=True)
        assert (target / 'sw.js').exists(), "Run npm run build first"
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Silent, directory=root))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/check-desk-react/"
        finally:
            server.shutdown()
            server.server_close()


def check(page, context, url):
    errors = []
    page.set_default_timeout(8000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null || document.body.innerText.includes('Offline cache prepared')", timeout=45000)
    page.evaluate("async () => { await navigator.serviceWorker.ready }")
    context.set_offline(True)
    page.reload()
    expect(page.locator('.pwa-strip')).to_contain_text('Offline')
    button = lambda title: page.get_by_role('button', name=title, exact=True)
    nav = lambda title: page.locator('.tal-nav').get_by_role('button', name=title, exact=True).click()
    cell = lambda name: page.locator(f'.tal [data-cell="{name}"]')
    def move(frm, to):
        cell(frm).click()
        cell(to).click()

    def training():
        page.locator('.gm-today').get_by_role('button', name='Play like Tal').click()

    def saved():
        expect(page.locator('.pwa-strip')).to_contain_text('Saved locally')

    def layout():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), page.viewport_size
        assert page.evaluate("Array.from(document.querySelectorAll('.tal .board')).every(b=>Math.abs(b.offsetWidth-b.offsetHeight)<=1)")

    training()
    expect(page.locator('.tal .board .piece-art')).to_have_count(30)
    page.wait_for_function("Array.from(document.querySelectorAll('.tal .piece-art')).every(i=>i.complete && i.naturalWidth)")
    button("Start Tactical puzzles").click()
    button("Pause Tactical puzzles").click()
    page.locator('.tal-block .uc-face').first.click()
    expect(page.locator('.tal-ring')).to_have_attribute("aria-label", "15 of 60 minutes logged")
    page.locator('.tal-left textarea').fill("Open the h-file.")
    button("Save notes").click()
    button("Think 3 min").click()
    expect(cell("g5")).to_be_disabled()
    page.locator('.tal-toolbar button[aria-pressed=true]').click()
    cell("g5").focus()
    page.keyboard.press("Enter")
    page.keyboard.press("ArrowUp")
    expect(cell("g6")).to_be_focused()
    page.keyboard.press("Enter")
    move("h4","h5")
    move("h1","h5")
    expect(page.locator(".tal-solution")).to_contain_text("Matched the full line")
    page.locator('.tal .uc-switch .uc-face').click()
    depth=page.locator('.tal-eval select')
    expect(depth).to_have_value('19')
    expect(page.locator('.tal-eval')).to_contain_text('Position evaluated',timeout=60000)
    expect(page.locator('.tal-eval')).to_contain_text('depth 19')
    depth.select_option('12')
    expect(page.locator('.tal-eval')).to_contain_text('depth 12',timeout=20000)
    button('Next').click()
    button('Position').click()
    page.locator('.tal .uc-switch .uc-face').click()
    button("Next position").last.click()
    page.locator(".tal-notation summary").click()
    entry = page.get_by_label("Chess move",exact=True)
    entry.fill("a1a1")
    entry.press("Enter")
    expect(page.locator(".tal-notation")).to_contain_text("legal move")
    entry.fill("f3")
    entry.press("Enter")
    move("f3","e2")
    expect(page.locator(".tal-solution")).to_contain_text("Matched the full line")
    button('Next position').last.click()
    button("Hint").click()
    move("b2","b3")
    expect(page.locator(".tal-status")).to_contain_text("differs")
    button("Reveal line").click()
    button("Compare my move · b3").click()
    expect(page.locator(".tal-review-title")).to_contain_text("Your variation")
    button("Exit variation").click()
    button("Previous position").click()
    button("Previous position").click()
    expect(page.locator('.tal-left textarea')).to_have_value("Open the h-file.")
    print("PASS  Offline app, SVG pieces, multi-ply drills, alternatives, notes and Stockfish",flush=True)
    nav("12 weeks")
    page.locator('.tal-week .uc-face').first.click()
    expect(page.locator('.tal-plan')).to_contain_text("Week 2")
    nav("Playbook")
    button('Add to repertoire').click()
    expect(button('Practice in repertoire')).to_be_visible()
    saved()
    page.reload()
    training()
    expect(page.locator('.tal-weeklink')).to_contain_text("Week 2")
    expect(page.locator('.tal-ring')).to_have_attribute("aria-label", "15 of 60 minutes logged")
    nav("Positions")
    expect(page.locator('.tal-catalog')).to_contain_text("1 unaided / 1 attempt")
    expect(page.locator('.tal-entry')).to_have_count(20)
    page.get_by_label("Tactical theme").select_option('7')
    expect(page.locator('.tal-entry')).to_have_count(1)
    page.locator('.tal-entry').click()
    expect(page.locator('.tal-board-card h2')).to_contain_text("Greek Gift")
    print("PASS  Routine, weeks, filtering, repertoire and IndexedDB reload",flush=True)
    nav("Rapid 30")
    button("Start 10+0").click()
    move("e2","e4")
    expect(page.locator('.tal-movelist span')).to_have_count(2,timeout=20000)
    button('Pause').click()
    saved()
    page.reload()
    training()
    expect(page.locator('.tal-movelist span')).to_have_count(2)
    button('Resume').click()
    button('Resign').click()
    expect(page.locator(".tal-journal")).to_contain_text("loss")
    page.locator('.tal-journal button').first.click()
    page.get_by_label('What will I do differently?').fill("Check counterplay.")
    page.locator('dialog .uc-choice .uc-face').last.click()
    button("Save review").click()
    expect(page.locator(".tal-journal")).to_contain_text("Check counterplay.")
    expect(page.locator(".tal-journal")).to_contain_text("Reviewed")
    page.locator('.tal-journal').get_by_role('button',name='Analyze',exact=True).click()
    expect(page.locator('.tal .live-status')).to_contain_text('Position evaluated', timeout=20000)
    button("Back to Rapid 30").click()
    saved()
    page.reload()
    training()
    nav("Rapid 30")
    expect(page.locator(".tal-journal")).to_contain_text("Reviewed")
    print("PASS  Offline 10+0 engine reply, saved match, review, post-game analysis",flush=True)
    for width in (320,393,768,910,1024,1440):
        page.set_viewport_size({"width":width,"height":910})
        for title in ("Today","Positions","Playbook","12 weeks","Rapid 30"):
            nav(title)
            layout()
    page.set_viewport_size({"width":393,"height":852})
    page.reload()
    page.locator('.gm-mobile').get_by_role('button',name='Train',exact=True).click()
    page.locator('.gm-sheet').get_by_role('button',name='Play like Tal',exact=True).click()
    expect(page.locator(".tal-board-card")).to_be_visible()
    print("PASS  30 responsive layouts and mobile navigation, no page errors",flush=True)

    # Every board uses stock local assets even if the theme has never been opened online.
    js = '''
        import {THEME_IDS,THEMES,customDraft} from './src/theme-model.mjs';
        import {PIECE_SETS,BOARD_THEMES} from './src/board-prefs.mjs';
        const themes=[...THEME_IDS,'custom'];
        console.log(JSON.stringify(PIECE_SETS.map((pieceSet,i)=>({
          pieceSet,board:BOARD_THEMES[i%BOARD_THEMES.length][0],
          theme:themes[i%themes.length],customTheme:customDraft(THEMES.grandmaster),
          pieceFavorites:['pixel'],themeFavorites:['ivory'],motion:'reduced'
        }))));
    '''
    prefs = json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=Path(__file__).resolve().parents[1]))
    for sample in prefs:
        page.evaluate("p=>localStorage.setItem('chessdesk-ui-v4',JSON.stringify(p))",sample)
        page.reload()
        training()
        expect(page.locator('html')).to_have_attribute('data-theme',sample['theme'])
        expect(page.locator('html')).to_have_attribute('data-board',sample['board'])
        page.wait_for_function('''set=>Array.from(document.querySelectorAll(".tal .piece-art")).length>10 &&
          Array.from(document.querySelectorAll(".tal .piece-art")).every(i=>i.complete&&i.naturalWidth&&i.src.includes("/pieces/"+set+"/"))''',
          arg=sample["pieceSet"])
        layout()
    print("PASS  Offline exercise with 22 piece sets, 6 boards, 17 presets and a custom theme",flush=True)

    # Exercise export and atomic restore through the UI in the temporary profile.
    page.set_viewport_size({"width":1360,"height":960})
    page.get_by_title('Workspace',exact=True).click()
    button('Settings & backups').click()
    with page.expect_download() as dl:
        button('Export JSON backup').click()
    original=json.loads(dl.value.path().read_text())
    assert len(original['tal']['rapid'])==1 and original['games']==[]
    assert original['tal']['weeks']==[1] and len(original['sessions'])==1
    assert original['tal']['records']['h-file']['clean']==1
    assert original['tal']['records']['route']['clean']==0
    restored=json.loads(json.dumps(original))
    restored.pop('tal')
    restored['games']=[dict(id='sample', end=1797000000, mode='rapid', color='White',
      opponent='Test Player',result='win',opening='Italian',time='600',pgn='1. e4 e5 2. Nf3 Nc6 1-0')]
    def load(data):
        page.get_by_label('Restore Chess Desk JSON backup').set_input_files({
            'name':'test.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
        expect(page.get_by_text('Backup restored and verified in IndexedDB.',exact=True)).to_be_visible()
        saved()
        page.reload()
        training()
    load(restored)
    expect(page.locator('.tal-weeklink')).to_contain_text('Week 1')
    nav('Rapid 30')
    button('Add to challenge').click()
    expect(page.locator('.tal-journal')).to_contain_text('Test Player')
    expect(button('Add to challenge')).to_have_count(0)
    button('Unlink').click()
    saved()
    page.get_by_title('Workspace',exact=True).click()
    button('Settings & backups').click()
    load(original)
    expect(page.locator('.tal-weeklink')).to_contain_text('Week 2')
    nav('Rapid 30')
    expect(page.locator('.tal-journal')).to_contain_text('Check counterplay.')
    assert not errors, errors
    print('PASS  JSON restore, legacy migration, imported rapid linking and review recovery',flush=True)


if __name__=="__main__":
    with host() as url, sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),headless=True)
        context=browser.new_context(viewport={"width":1366,"height":970},reduced_motion='reduce')
        page=context.new_page()
        try:
            check(page,context,url)
        finally:
            browser.close()
