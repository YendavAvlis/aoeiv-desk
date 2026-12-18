"""Run against the production build with Playwright in a temporary offline profile."""
import json
import os
import runpy
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

host = runpy.run_path(str(Path(__file__).with_name('check-tal.py')))['host']


def check(page, context, url):
    errors = []
    page.set_default_timeout(10000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null || document.body.innerText.includes('Offline cache prepared')", timeout=45000)
    page.evaluate("async () => { await navigator.serviceWorker.ready }")
    context.set_offline(True)
    page.reload()
    expect(page.locator('.pwa-strip')).to_contain_text('Offline')
    studio = page.locator('.ts-studio')
    def b(label):
        return studio.get_by_role('button', name=label, exact=True)
    def cell(sq):
        return page.locator('.ts-grid [data-cell="'+sq+'"]')
    def move(start, end):
        cell(start).click()
        cell(end).click()
    def enter():
        page.locator('.gm-today').get_by_role('button', name='Tactical Studio').click()
    def saved():
        expect(page.locator('.pwa-strip')).to_contain_text('Saved locally')
    def widths():
        for width in (320,393,768,910,1024,1440):
            page.set_viewport_size({'width':width,'height':900})
            assert page.evaluate('''() => {
              const node = document.querySelector('.ts-studio');
              const board = node.querySelector('.board');
              return document.documentElement.scrollWidth<=innerWidth+1 &&
                node.scrollWidth <= node.offsetWidth+1 &&
                Math.abs(board.offsetWidth-board.offsetHeight)<=1
            }'''),width
        page.set_viewport_size({'width':393,'height':852})
    enter()
    expect(studio).to_contain_text('10 positions today')
    widths()
    studio.locator('.ts-quick .uc-option').first.click()
    b('Start focus · 5 min').click()
    expect(page.locator('dialog.ts-focus')).to_be_visible()
    expect(studio.locator('.ts-decisions button')).to_have_count(5)
    widths()
    b('Maximize board').click()
    expect(studio.locator('.ts-coach')).to_be_hidden()
    b('Show controls').click()
    b('Pause timer').click()
    expect(cell('d3')).to_be_disabled()
    saved()
    page.reload()
    enter()
    expect(studio).to_contain_text('Session paused')
    b('Resume session').click()
    b('Hint').click()
    move('d3','h7')
    expect(studio).to_contain_text('Review in 1 day')
    expect(studio.locator('.ts-reply')).to_contain_text('Stockfish replies',timeout=18000)
    expect(studio.locator('.ts-rate')).to_have_count(0)
    widths()
    b('Next').click()
    move('g5','g6')
    expect(studio).to_contain_text('Your turn again')
    saved()
    page.reload()
    enter()
    if b('Resume session').count():
        b('Resume session').click()
    move('h4','h5')
    move('h1','h5')
    expect(studio).to_contain_text('Review in 3 days')
    studio.locator('.ts-rate button').nth(1).click()
    expect(studio).to_contain_text('Review in 7 days')
    studio.locator('.ts-rate button').last.click()
    expect(studio).to_contain_text('Review in 30 days')
    page.keyboard.press('Escape')
    expect(page.locator('dialog.ts-focus')).to_have_count(0)
    b('Focus mode').click()
    strip = studio.locator('.ts-step-center')
    strip.dispatch_event('touchstart', {'touches':[{'identifier':1,'clientX':252,'clientY':420}]})
    strip.dispatch_event('touchend', {'changedTouches':[{'identifier':1,'clientX':48,'clientY':420}]})
    expect(studio.locator('.ts-top')).to_contain_text('3 / 10')
    studio.locator('.ts-decisions button').nth(1).click()
    expect(studio).to_contain_text('Review in 10 minutes')
    expect(studio.locator('.ts-reply')).to_contain_text('Qxf7#',timeout=18000)
    picker=studio.get_by_role('group',name='Stockfish depth')
    picker.locator('.uc-face').last.click()
    expect(picker.get_by_role('radio',name='19')).to_be_checked()
    expect(studio.locator('.ts-engine summary')).to_contain_text('d19',timeout=60000)
    expect(studio.locator('.ts-scan')).to_have_count(2)
    studio.locator('.ts-scan .ts-line').first.click()
    expect(studio.locator('.ts-playback')).to_contain_text('Qxf7#')
    b('Back to board').click()
    print('PASS  Offline decisions, real Stockfish defense, hint and confidence ratings, swipe and recovery',flush=True)

    b('Play it out').click()
    expect(picker.get_by_role('radio',name='19')).to_be_checked()
    picker.locator('.uc-face').nth(1).click()
    studio.locator('.uc-choice .uc-face').first.click()
    expect(studio.locator('.ts-meter')).to_be_visible(timeout=18000)
    move('g7','g6')
    expect(b('Save & compare')).to_be_enabled(timeout=18000)
    expect(studio.locator('.ts-line').first).to_contain_text('3…g6')
    b('Save & compare').click()
    expect(studio.locator('.ts-compare button')).to_have_count(1)
    b('Try again').click()
    move('g8','f6')
    expect(b('Save & compare')).to_be_enabled(timeout=18000)
    b('Save & compare').click()
    expect(studio.locator('.ts-compare button')).to_have_count(2)
    expect(studio.locator('.ts-compare')).to_contain_text('White wins')
    widths()
    studio.locator('.ts-compare button').last.click()
    b('Forward').click()
    expect(studio.locator('.ts-playback')).to_contain_text('2 / 2')
    b('Back to board').click()
    b('Back to studio').click()
    b('Saved lines').click()
    expect(studio.locator('.ts-lib-item')).to_have_count(1)
    studio.locator('[aria-label="Practice goal"]').select_option('Find a defense')
    studio.locator('.ts-features button').first.click()
    expect(studio.locator('.ts-coach')).to_contain_text('Find a defense')
    b('Back to studio').click()
    studio.locator('[aria-label="Practice goal"]').select_option('Convert an advantage')
    studio.locator('.ts-features button').first.click()
    expect(studio.locator('.ts-coach')).to_contain_text('Convert an advantage')
    widths()
    print('PASS  Black practice, mate, evaluation bar, replay, comparison, defense and conversion',flush=True)
    b('Set timer').click()
    b('5 min').click()
    page.evaluate('''() => {const now=Date.now; Date.now=()=>now()+302000}''')
    b('Log session').click()
    expect(studio).to_contain_text('Session logged')
    saved()
    page.set_viewport_size({'width':1440,'height':920})
    page.reload()

    def settings():
        page.get_by_title('Workspace',exact=True).click()
        page.get_by_role('button',name='Settings & backups',exact=True).click()

    def restore(data):
        page.get_by_label('Restore Chess Desk JSON backup').set_input_files({
            'name':'example.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
        expect(page.get_by_text('Backup restored and verified in IndexedDB.',exact=True)).to_be_visible()
        saved()
        page.reload()

    settings()
    with page.expect_download() as dl:
        page.get_by_role('button',name='Export JSON backup',exact=True).click()
    original=json.loads(dl.value.path().read_text())
    assert len(original['tactics']['attempts']['d:alarm'])==2
    assert original['tactics']['reviews']['t:h-file']['grade']=='mastered'
    assert len(original['sessions'])==1 and original['sessions'][0]['minutes']==5
    assert not original['games']
    js="""
        import {defaults} from './src/model.mjs';
        import {ENGINE,fingerprint} from './src/engine-model.mjs';
        const s=defaults();delete s.tactics;
        const pgn='1. f3 e5 2. g4 Qh4# 0-1';
        s.games=[{id:'example',color:'White',opponent:'Test player',pgn,opening:'Test',end:Math.floor(Date.now()/1000)-30,mode:'rapid',result:'loss',time:'600',eco:'',rating:null,oppRating:null,accuracy:null}];
        s.engineReports={example:{engine:ENGINE,signature:fingerprint(pgn),at:Date.now(),depth:10,positions:[{kind:'cp',value:25,depth:10,pv:['e2e4']},{kind:'cp',value:-180,depth:10,pv:['e7e5']}]}};
        console.log(JSON.stringify(s));
    """
    sample=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=Path(__file__).resolve().parents[1]))
    restore(sample)
    page.get_by_title('Train',exact=True).click()
    page.locator('.gm-sidebar').get_by_role('button',name='Personal puzzles',exact=True).click()
    page.get_by_role('button',name='Play it out',exact=True).click()
    expect(studio).to_contain_text('You played f3')
    move('e2','e4')
    expect(b('Save & compare')).to_be_enabled(timeout=18000)
    b('Save & compare').click()
    saved()
    page.reload()
    enter()
    expect(studio.locator('.ts-compare')).to_contain_text('1.e4')
    b('Back to exercise').click()
    move('e2','e4')
    expect(studio).to_contain_text('Review in 1 day')
    settings()
    restore(original)
    enter()
    b('Back to studio').click()
    b('Saved lines').click()
    expect(studio.locator('.ts-library')).to_contain_text('2 saved')
    assert not errors,errors
    print('PASS  30 responsive layouts, study log, migration, personal position, offline replies and JSON restore',flush=True)


if __name__=='__main__':
    with host() as url,sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),headless=True)
        context=browser.new_context(viewport={'width':1366,'height':970},reduced_motion='reduce',has_touch=True)
        try:
            check(context.new_page(),context,url)
        finally:
            browser.close()
