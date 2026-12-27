"""Valida lote completo antes de gerar o SQL para homologação."""
import csv,json,sys,pathlib,datetime
from urllib.parse import urlsplit
src=pathlib.Path(sys.argv[1])
with src.open(encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f)) if src.suffix.lower()=='.csv' else json.load(f)
if not isinstance(rows,list) or not rows: raise ValueError('Envie um lote não vazio')
out=['begin;']
seen=set()
for n,row in enumerate(rows,1):
    def val(key):
        v=row.get(key)
        if not isinstance(v,str) or not v.strip():raise ValueError(f'Item {n}: {key}')
        return v.strip()
    def sql(s):return "'"+s.replace("'","''")+"'"
    options=row['opcoes']
    if isinstance(options,str):options=json.loads(options)
    if not isinstance(options,list) or not 2<=len(options)<=6 or not all(isinstance(x,str) and x.strip() for x in options) or len(set(options))!=len(options):raise ValueError(f'Item {n}: opções inválidas')
    y=int(row['ano_prova'])
    if not 1900<=y<=datetime.date.today().year:raise ValueError('Ano da prova inválido')
    if val('correta') not in options or val('validacao')!='revisada':raise ValueError('Revise o gabarito e a autorização')
    url=urlsplit(val('fonte'))
    if url.scheme!='https' or not url.hostname or url.username:raise ValueError('URL inválida')
    key=(val('instituicao'),str(y),str(row['numero']),int(row['ano']))
    if key in seen:raise ValueError('Questão repetida')
    seen.add(key)
    args=[key[0],str(y),key[2],str(key[3]),val('disciplina'),val('assunto'),val('pergunta'),json.dumps(options,ensure_ascii=False),val('correta'),val('motivo'),val('fonte'),val('licenca'),val('nivel')]
    out.append('insert into public.gea_questoes(instituicao,ano_prova,numero,ano,disciplina,assunto,pergunta,opcoes,correta,motivo,fonte,licenca,nivel) values ('+','.join(map(sql,args))+');')
print('\n'.join(['set standard_conforming_strings=on;',*out,'commit;']))
