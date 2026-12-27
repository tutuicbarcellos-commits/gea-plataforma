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
 contribuicoes=[]
 chamadas_videos=[]
 def mock(r):
    u=urlparse(r.request.url)
    if u.hostname=='127.0.0.1' and not u.path.startswith('/api'):return r.continue_()
    if u.path=='/api/videoaulas':
        chamadas_videos.append(r.request.post_data_json)
        return r.fulfill(json=[{'id':'exemplo0001','titulo':'Aula sintética','canal':'Canal sintético','views':2500,'tempo':300,'data':'2026-01-01','score':0.9}])
    if u.hostname!='local-test.supabase.co':return r.fulfill(json=[])
    nome=u.path.split('/')[-1]
    if nome=='estudos_resultados' and r.request.method=='POST':respostas.append(dict(r.request.post_data_json,criado='2026-12-26T13:00Z'))
    if nome=='estudos_contribuicoes' and r.request.method=='POST':contribuicoes.append(dict(r.request.post_data_json,id='teste-mat',estado='Aguardando moderação',criado_em='2026-12-26T13:00Z'))
    dados={'estudos_contribuicoes':contribuicoes,'estudos_perfis':[{'ano':9}],'estudos_curriculo':[dict(ano=9,disciplina='Matemática')],'estudos_resumo':{},'perfis':[{'id':'teste','nome':'Ana','papel':'aluno'}],'estudos_resultados':respostas}
    r.fulfill(json=dados.get(nome,[]))
 page.route('**/*',mock)
 page.add_init_script("Math.random=()=>0.75;localStorage.setItem('sb-local-test-auth-token',JSON.stringify({access_token:'test',refresh_token:'test',expires_at:Date.now()/1000+3600,token_type:'bearer',user:{id:'teste'}}))")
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
    clicar('Compartilhar resumo')
    d=page.get_by_role('dialog')
    d.locator('input[name="titulo"]').fill('Resumo sintético')
    d.locator('input[name="assunto"]').fill('Equação do segundo grau')
    d.locator('textarea[name="resumo"]').fill('Exemplo autoral sintético para validar o envio.')
    d.get_by_role('checkbox',name='Sou autor',exact=False).check()
    d.get_by_role('button',name='Enviar para moderação').click()
    d.get_by_text('Material recebido. Aguarde a moderação.',exact=True).wait_for()
    assert contribuicoes[0]['ano']==9 and contribuicoes[0]['autorizado']
    clicar('Fechar')
    print('Biblioteca: envio sintético para moderação registrado.')
    campo=page.get_by_placeholder('Buscar conteúdos, exercícios e materiais')
    campo.fill('Equação do segundo grau');campo.press('Enter')
    page.get_by_text('Aula sintética',exact=True).wait_for()
    assert chamadas_videos[0]['q']=='Equação do segundo grau'
    page.get_by_role('button',name='Praticar',exact=True).click();clicar('Começar prática')
    for f in page.locator('fieldset').filter(has=page.get_by_role('radio')).all():
        f.get_by_role('radio').nth(1).check()
    clicar('Concluir e ver nota')
    page.get_by_text('Resultado salvo',exact=False).first.wait_for()
    page.goto('http://127.0.0.1:5181/estudos?abrir=erros')
    clicar('Entender meu erro')
    page.get_by_text('Sua última resposta incorreta:',exact=False).first.wait_for()
    assert respostas[0]['acertos']==0
    print('Histórico:',len(respostas[0]['respostas']),'respostas')
 except:
    print(page.locator('body').inner_text()[-800:]);raise
 b.close()
