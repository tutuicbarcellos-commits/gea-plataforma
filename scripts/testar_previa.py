"""Verificação Chromium local do acervo de demonstração (sem rede externa ou dados reais).
Vite na porta 5181. CHROME_BIN e AXE_JS opcionais.
"""
import os
import json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN', '/usr/bin/chromium'),
                                args=['--no-sandbox', '--disable-dev-shm-usage'])
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(8000)
    page_errors = []
    externos = []
    page.on('pageerror', lambda e: page_errors.append(str(e)))
    def interceptar(route):
        url = urlparse(route.request.url)
        if url.hostname == '127.0.0.1':
            return route.continue_()
        externos.append(url.hostname)
        route.abort()
    page.route('**/*', interceptar)
    page.goto('http://127.0.0.1:5181/previa-estudos')
    page.get_by_role('heading', name='Central de Estudos', exact=True).wait_for()
    for width in [390,768,1440]:
        page.set_viewport_size({'width':width,'height':900})
        overflow = page.evaluate("document.documentElement.scrollWidth > innerWidth+2")
        assert not overflow, f'Overflow do painel em {width}px'
        campo = page.get_by_role('searchbox',name='Buscar conteúdos')
        campo.fill('Probabilidade')
        campo.press('Enter')
        dialog = page.get_by_role('dialog')
        dialog.get_by_role('heading',name='Probabilidade',exact=True).wait_for()
        dialog.get_by_text('Exemplo resolvido',exact=True).wait_for()
        assert dialog.evaluate("e=>e.scrollWidth <= e.clientWidth+2"), f'Overflow do acervo em {width}px'
        dialog.get_by_text('Confira se entendeu',exact=True).click()
        dialog.get_by_text('Ver resposta',exact=True).click()
        page.keyboard.press('Escape')
        dialog.wait_for(state='hidden')
        campo.fill('Assuntozzzinexistente')
        campo.press('Enter')
        dialog.get_by_text('Este assunto ainda não está no acervo interno.',exact=True).wait_for()
        dialog.get_by_text('Outras fontes de estudo',exact=True).click()
        assert dialog.get_by_role('link',name='Toda Matéria').is_visible()
        assert 'wikipedia' not in dialog.inner_text().lower()
        page.keyboard.press('Escape')
        dialog.wait_for(state='hidden')
        print(f'OK: {width}px, busca, explicação, fallback, teclado/diálogo.')
    page.get_by_role('button',name='Compartilhar resumo').click()
    dialog=page.get_by_role('dialog')
    dialog.get_by_role('textbox').fill('Resumo sintético')
    dialog.get_by_role('button',name='Pré-visualizar').click()
    dialog.get_by_text('Sem publicação',exact=False).wait_for()
    page.keyboard.press('Escape')
    page.get_by_role('button',name='Meus erros').click()
    dialog.get_by_role('button',name='2/6',exact=True).click()
    dialog.get_by_text('Tente outra vez.',exact=False).wait_for()
    page.keyboard.press('Escape')
    print('OK: prévia de resumo sem publicação e explicação do erro de exemplo.')
    axe = os.environ.get('AXE_JS')
    if axe:
        page.add_script_tag(path=axe)
        resultados = page.evaluate("async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})")
        print('Axe painel:',json.dumps([{'id':v['id'],'impacto':v['impact'],'elementos':len(v['nodes']),'alvos':[n['target'] for n in v['nodes']]} for v in resultados['violations']],ensure_ascii=False))
    assert not page_errors, page_errors
    print('Erros JS:',len(page_errors),'; domínios externos bloqueados no teste:',sorted(set(externos)))
    browser.close()
