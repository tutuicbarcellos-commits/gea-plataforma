"""Teste local com VITE_SUPABASE_URL=https://local-test.supabase.co e chave pública simulada."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import time,json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME_BIN','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page()
 page.set_default_timeout(4000)
 page.on('pageerror',lambda e: print('erro',e))
 respostas=[]
 def mock(r):
    u=urlparse(r.request.url)
    if u.hostname=='127.0.0.1' and not u.path.startswith('/api'):return r.continue_()
    if u.hostname=='pt.wikipedia.org':return r.fulfill(json={'query':{'pages':[]}})
    if u.hostname!='local-test.supabase.co':return r.fulfill(json=[])
    nome=u.path.split('/')[-1]
    if nome=='estudos_resultados' and r.request.method=='POST':respostas.append(dict(r.request.post_data_json,criado='2026-12-26T13:00Z'))
    dados={'estudos_perfis':[{'ano':9}],'estudos_curriculo':[dict(ano=9,disciplina='Matemática')],'estudos_resumo':{},'perfis':[{'id':'teste','nome':'Ana','papel':'aluno'}],'estudos_resultados':respostas}
    r.fulfill(json=dados.get(nome,[]))
 page.route('**/*',mock)
 page.add_init_script("localStorage.setItem('sb-local-test-auth-token',JSON.stringify({access_token:'test',refresh_token:'test',expires_at:Date.now()/1000+3600,token_type:'bearer',user:{id:'teste'}}))")
 page.goto('http://127.0.0.1:5181/estudos')
 def clicar(label):page.get_by_text(label,exact=True).first.click()
 try:
    page.get_by_text('Entendi',exact=True).first.click(timeout=800)
 except:pass
 try:
    for w in [390,1440]:
        page.set_viewport_size(dict(width=w,height=900))
        clicar('Compartilhar resumo')
        page.locator('dialog textarea').first.wait_for()
        clicar('Fechar')
        print('Largura',w,'overflow',page.evaluate('document.documentElement.scrollWidth-innerWidth'))
    campo=page.get_by_placeholder('O que você quer aprender hoje?')
    campo.fill('Equação do segundo grau');campo.press('Enter')
    page.get_by_role('button',name='Praticar',exact=True).click();clicar('Começar prática')
    for f in page.locator('fieldset').all():
        for a in f.locator('label').all():
            if '−' in a.inner_text():a.click();break
    clicar('Concluir e ver nota')
    page.get_by_text('Resultado salvo',exact=False).first.wait_for()
    page.goto('http://127.0.0.1:5181/estudos?abrir=erros')
    clicar('Entender meu erro')
    print('Histórico:',len(respostas[0]['respostas']),'respostas')
 except:
    print(page.locator('body').inner_text()[-800:]);raise
 b.close()
