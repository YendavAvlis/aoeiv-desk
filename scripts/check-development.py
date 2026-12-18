"""Exercise the v5.8–6.0 production PWA offline in an isolated Chromium profile."""
import json
import os
import runpy
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

host = runpy.run_path(str(Path(__file__).with_name('check-tal.py')))['host']


def fixture():
    # Deterministic test reports exercise the UI. The last test also runs the actual WASM worker.
    js = """
    import {defaults} from './src/model.mjs';
    import {ENGINE,fingerprint} from './src/engine-model.mjs';
    import {classics} from './src/study-library.mjs';
    import {Chess} from 'chess.js';
    const s=defaults(), pgn=classics[0].pgn, board=new Chess();
    delete s.academy;
    board.loadPgn(pgn);
    const moves=board.history({verbose:true}).map(m=>m.lan);
    s.games=Array.from({length:20},(_,j)=>{
      const id='sample'+j;
      const g={id,color:'White',opponent:'Opponent '+j,pgn,opening:'Test game',end:Math.floor(Date.now()/1000)-30-j*3600,mode:'rapid',result:'win',time:'600',eco:'',rating:null,oppRating:null,accuracy:null};
      const positions=Array.from({length:moves.length+1},(_,i)=>({
        kind:'cp',value:i%2?(i%4===1&&j<10?-140:15):20,depth:10,
        pv:i?moves.slice(i,i+5):['d2d4','d7d5','c2c4']
      }));
      if(j!==2)s.engineReports[id]={engine:ENGINE,signature:fingerprint(pgn),depth:10,at:Date.now(),positions};
      return g;
    });
    s.reviews.sample0={lesson:'My original lesson',notes:'Keep this note',critical:'',phase:'Opening',tags:[],reviewed:true,updated:Date.now()};
    s.games.push({...s.games[0],id:'short',color:'Black',opponent:'Short game',pgn:'1. f3 e5 2. g4 Qh4# 0-1',end:s.games.at(-1).end-3600});
    console.log(JSON.stringify(s));
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',js],
                      cwd=Path(__file__).resolve().parents[1]))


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

    def button(label):
        return page.get_by_role('button', name=label, exact=True)

    def saved():
        expect(page.locator('.pwa-strip')).to_contain_text('Saved locally')

    def nav(group, title):
        page.set_viewport_size({'width':1440,'height':950})
        entry=page.locator('.gm-sidebar').get_by_role('button',name=title,exact=True)
        if not entry.is_visible():
            page.get_by_title(group,exact=True).click()
        entry.click()

    def restore(data):
        page.get_by_label('Restore Chess Desk JSON backup').set_input_files({
            'name':'example.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
        expect(page.get_by_text('Backup restored and verified in IndexedDB.',exact=True)).to_be_visible()
        saved()
        page.reload()

    def backup():
        nav('Workspace','Settings & backups')
        with page.expect_download() as out:
            button('Export JSON backup').click()
        return json.loads(out.value.path().read_text())

    def widths(name):
        for width in (320,393,768,910,1024,1440):
            page.set_viewport_size({'width':width,'height':930})
            info = page.evaluate('''() => {
              const node = document.querySelector('.cd6');
              const board = node.querySelector('.board');
              return [document.documentElement.scrollWidth-innerWidth,node.scrollWidth-node.offsetWidth,
                board ? Math.abs(board.offsetWidth-board.offsetHeight):0]
            }''')
            assert max(info)<=1,(name,width,info)
            if os.environ.get("CHESS_QA_DIR") and width in (320,393,1440):
                page.wait_for_timeout(150)
                page.screenshot(path=str(Path(os.environ['CHESS_QA_DIR'])/(name+str(width)+'.png')),animations='disabled')
        page.set_viewport_size({'width':393,'height':870})

    def academy():
        page.locator('.gm-today').get_by_role('button',name='Grandmaster Academy').click()
        expect(page.locator('.academy')).to_be_visible()

    def move(start, end):
        for sq in (start,end):
            page.locator('.ts-grid [data-cell="'+sq+'"]').click()

    academy()
    expect(page.locator('.acad-card')).to_have_count(8)
    widths('masters')
    page.locator('.acad-card').filter(has_text='Bobby Fischer').click()
    expect(page.locator('.acad-exercises button')).to_have_count(4)
    widths('program')
    button('Train position').click()
    expect(page.locator('.ts-studio')).to_contain_text('Queen chase')
    move('b6','a4')
    expect(page.locator('.ts-studio')).to_contain_text('Your turn again')
    move('a4','c3')
    expect(page.locator('.ts-studio')).to_contain_text('Review in 3 days')
    button('Back to studio').click()
    button('Return to Academy').click()
    expect(page.locator('.acad-stats')).to_contain_text('1/4')
    tabs=page.locator('.acad-tabs .uc-option')
    tabs.nth(1).click()
    page.locator('.academy .uc-choice .uc-face').click()
    expect(page.locator('.acad-stats')).to_contain_text('1/2')
    button('Next').click()
    expect(page.locator('.replay-workspace')).to_contain_text('1/')
    page.get_by_role('textbox',name='Study notes',exact=True).fill('Check the knight on b6.')
    button('Save study notes').click()
    expect(button('Saved in Master games')).to_be_disabled()
    page.get_by_label('Model game').select_option('1')
    expect(page.get_by_role('textbox',name='Study notes',exact=True)).to_have_value('')
    page.get_by_label('Model game').select_option('0')
    expect(page.get_by_role('textbox',name='Study notes',exact=True)).to_have_value('Check the knight on b6.')
    widths('game')
    tabs.nth(2).click()
    button('Add to repertoire').click()
    expect(button('Practise this line')).to_be_visible()
    widths('opening')
    button('Practise this line').click()
    expect(page.locator('.repertoire-lab')).to_contain_text('Black to move')
    saved()
    page.reload()
    academy()
    expect(page.locator('.acad-stats b')).to_have_text(['1/4','0','1/2','1/2'])
    original=backup()
    assert original['advanced']['study']['fischer-1956']=='Check the knight on b6.'
    assert original['academy']=={'active':'fischer','read':['fischer-1956']}
    print('PASS  Academy, multi-move exercise, model game, opening practice and persistence',flush=True)
    restore(fixture())
    nav('Insights','Personal Chess DNA')
    profile=page.locator('.dna-list button')
    expect(profile).to_have_count(7)
    expect(profile.nth(1)).to_contain_text('pp')
    expect(page.locator('.dna-chart g[role=button]')).to_have_count(7)
    widths('dna')
    page.locator('.dna-chart g[role=button]').nth(1).press('Enter')
    expect(page.locator('.dna-details h2')).to_have_text('Tactical awareness')
    profile.first.click()
    page.locator('.dna-details .six-jump').nth(2).click()
    expect(page.locator('.coach-page')).to_contain_text('outside the saved analysis')
    expect(page.locator('.six-position')).to_contain_text('Before 4.dxe5')
    nav('Insights','Personal Chess DNA')
    page.locator('.dna-filters .uc-option').last.click()
    expect(page.locator('.dna-details')).to_contain_text('Score pending')
    page.locator('.dna-filters .uc-option').nth(3).click()
    expect(page.locator('.dna-details .six-jump').first).to_be_visible()
    page.locator('.dna-details .six-jump').first.click()
    expect(page.locator('.six-position')).to_contain_text('Before 4.dxe5')
    print('PASS  D3 keyboard controls, periods, side selection and exact positions with and without reports',flush=True)
    page.locator('.coach-page .six-jump').first.click()
    expect(page.locator('.six-position')).to_contain_text('Before 1.e4')
    page.locator('.six-position .uc-option').nth(1).click()
    button('Next coach move').click()
    expect(page.locator('.six-position .six-line button').first).to_have_attribute('aria-pressed','true')
    expect(page.locator('.six-position')).to_contain_text('1.d4')
    widths('coach')
    button('Add lesson to self-review').click()
    expect(button('Added to self-review')).to_be_disabled()
    saved()
    button('Retry 1.').click()
    expect(page.locator('.ts-studio')).to_contain_text('Opponent 0')
    move('d2','d4')
    expect(page.locator('.ts-studio')).to_contain_text('Review in 3 days')
    saved()
    revised=backup()
    r=revised['reviews']['sample0']
    assert r['notes']=='Keep this note' and r['reviewed'] and r['lesson'].startswith('My original lesson\n1.e4')
    assert revised['academy']=={'active':'','read':[]}
    print('PASS  Coach, saved lines, lesson append, retry and v5.7 migration',flush=True)
    page.reload()
    nav('Review','Post-game Coach')
    page.locator('.six-filter select').select_option('short')
    button('Open Stockfish').click()
    depth=page.get_by_role('combobox',name='Search depth',exact=True)
    expect(depth).to_have_value('19')
    depth.select_option('10')
    button('Close analysis').click()
    button('Open Stockfish').click()
    expect(depth).to_have_value('10')
    depth.select_option('19')
    expect(page.locator('.live-status')).to_contain_text('Position evaluated',timeout=60000)
    expect(page.locator('.coach-page')).to_contain_text('Actual depth 19')
    button('Quick evaluate selected position').click()
    expect(page.locator('.coach-page')).to_contain_text('quick evaluation (not saved)')
    button('Analyze game').click()
    expect(page.locator('.six-brief')).to_be_visible(timeout=60000)
    button('Save report').click()
    expect(page.locator('.six-coverage')).to_contain_text('4 / 4')
    expect(page.locator('.six-coverage')).to_contain_text('Depth 19')
    button('Personal Chess DNA').click()
    profile.nth(6).click()
    button('Train with Mikhail Tal').click()
    expect(page.locator('.acad-exercises button')).to_have_count(20)
    expect(button('Full Tal program')).to_be_visible()
    page.set_viewport_size({'width':393,'height':870})
    page.locator('.gm-mobile').get_by_role('button',name='Review',exact=True).click()
    page.locator('.gm-sheet').get_by_role('button',name='Post-game Coach',exact=True).click()
    expect(page.locator('.coach-page')).to_be_visible()
    saved()
    with_analysis=backup()
    short=with_analysis['engineReports']['short']
    assert short['depth']==19 and short['positions'][0]['depth']==19
    assert len(short['positions'])==5 and short['positions'][-1]['depth']==0
    restore(with_analysis)
    nav('Review','Post-game Coach')
    page.locator('.six-filter select').select_option('short')
    expect(page.locator('.six-coverage')).to_contain_text('Depth 19')
    print('PASS  Offline depth 19, live and quick evaluation, saved report and restore',flush=True)
    nav('Workspace','Settings & backups')
    restore(original)
    academy()
    expect(page.locator('.acad-stats b')).to_have_text(['1/4','0','1/2','1/2'])
    assert not errors,errors
    print('PASS  Offline Stockfish report, automatic summary, backup round trip and 36 layouts',flush=True)


if __name__=='__main__':
    with host() as url,sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),headless=True)
        context=browser.new_context(viewport={'width':1366,'height':970},reduced_motion='reduce',has_touch=True)
        page=context.new_page()
        try:
            check(page,context,url)
        except Exception:
            print('Page on failure',page.locator('body').inner_text()[-1150:],flush=True)
            raise
        finally:
            browser.close()
