import { describe, expect, it } from 'vitest';
import { catalogoAulas, buscarCatalogo, buscarAulaCatalogo, portaisEducacionais } from '../components/estudos/catalogo.js';
import { catalogoNovasAulas } from '../components/estudos/catalogoDados.js';
import { aulas } from '../components/estudos/aulas.js';

const buscaVariada = [
 ['Função do segundo grau','Função quadrática',9,'Matemática'],
 ['2ª Guerra Mundial','Segunda Guerra Mundial',9,'História'],
 ['espelho convexo','Espelhos esféricos',11,'Física'],
 ['ligações covalentes','Ligações químicas',10,'Química'],
 ['como calcular a fórmula de Bhaskara', 'Equação do segundo grau', 9, 'Matemática'],
 ['equações de 1º grau','Equação do primeiro grau',7,'Matemática'],
 ['quero aprender sobre fração','Frações',6,'Matemática'],
 ['regra de três','Razão e proporção',7,'Matemática'],
 ['juros compostos','Juros simples e compostos',12,'Matemática'],
 ['Pitagoras','Teorema de Pitágoras',9,'Matemática'],
 ['lei dos senos','Lei dos senos e dos cossenos',11,'Matemática'],
 ['logaritmos','Funções exponenciais e logaritmos',10,'Matemática'],
 ['PA e PG','Progressão aritmética e geométrica',11,'Matemática'],
 ['foto ssintese','Fotossíntese',7,'Ciências da Natureza'],
 ['fotossintese','Fotossíntese',7,'Ciências da Natureza'],
 ['duplicação do DNA','Replicação do DNA',10,'Biologia'],
 ['transcrição e tradução','Síntese proteica',12,'Biologia'],
 ['clorofila','Fotossíntese',7,'Ciências da Natureza'],
 ['mitose','Divisão celular',9,'Ciências da Natureza'],
 ['Darwin','Evolução e seleção natural',9,'Ciências da Natureza'],
 ['primeira lei de Mendel','Genética',12,'Biologia'],
 ['ciclo hidrológico','Ciclo da água',6,'Ciências da Natureza'],
 ['separação de misturas','Misturas e separação',6,'Ciências da Natureza'],
 ['VSEPR','Geometria molecular',10,'Química'],
 ['cinetica quimca','Cinética química',11,'Química'],
 ['Le Chatelier','Equilíbrio químico',11,'Química'],
 ['pH','Ácidos e bases',10,'Química'],
 ['calorimetria','Calor sensível',11,'Física'],
 ['primeira lei da termodinâmica','Termodinâmica',11,'Física'],
 ['lei de ohm','Eletricidade e Lei de Ohm',12,'Física'],
 ['refração','Óptica geométrica',11,'Física'],
 ['MRU','Cinemática',10,'Física'],
 ['revolucao rusa','Revolução Russa',9,'História'],
 ['corrida espacial','Guerra Fria',9,'História'],
 ['pólis','Grécia Antiga',6,'História'],
 ['Lei Áurea','Escravidão e abolição no Brasil',8,'História'],
 ['gentrificacão urbana','Gentrificação',11,'Geografia'],
 ['coordenadas geográficas','Cartografia',6,'Geografia'],
 ['pampa','Biomas brasileiros',7,'Geografia'],
 ['metafora','Figuras de linguagem',8,'Português'],
 ['concordância verbal','Concordância verbal e nominal',9,'Português'],
 ['coesão textual','Coesão e coerência',11,'Produção Textual'],
 ['texto editorial','Editorial',9,'Português'],
 ['Semana de Arte Moderna','Modernismo brasileiro',12,'Literatura'],
 ['Sartre','Existencialismo',12,'Filosofia'],
 ['maieutica','Sócrates e pensamento crítico',6,'Filosofia'],
 ['socializacao','Socialização',10,'Sociologia'],
 ['liberdade religiosa','Diversidade religiosa e liberdade de crença',7,'Ensino Religioso'],
 ['ponto de fuga','Perspectiva e profundidade',8,'Artes'],
 ['past simple','Simple past',7,'Inglês'],
 ['present progressive','Present continuous',7,'Inglês'],
 ['fair play','Esportes coletivos e cooperação',6,'Educação Física'],
];
const compat = ['Matemática','Português','Ciências da Natureza','História','Geografia','Filosofia','Ensino Religioso','Artes','Inglês','Educação Física'];

describe('Catálogo local da Central de Estudos',()=>{
  it('preserva o acervo pedagógico existente',()=>{
    expect(catalogoAulas.length).toBeGreaterThanOrEqual(87);
    for(const a of aulas){
      const atual = catalogoAulas.find(x=>x.titulo===a.titulo&&x.disciplina===a.disciplina);
      expect(atual?.conceito).toBe(a.conceito);
      expect(atual?.exemplo).toBe(a.exemplo);
    }
  });

  it.each(catalogoAulas.map(a=>[a.titulo,a.disciplina]))('localiza pelo título %s (%s)',(titulo,disciplina)=>{
    expect(buscarAulaCatalogo(titulo,disciplina)?.titulo).toBe(titulo);
  });

  it.each(buscaVariada)('interpreta "%s" como %s',(consulta,titulo,ano,disciplina)=>{
    expect(buscarAulaCatalogo(consulta,disciplina,ano)?.titulo).toBe(titulo);
  });

  it('lista apenas disciplinas permitidas quando nenhuma consulta é digitada',()=>{
    const grade=compat.map(d=>({ano:6,disciplina:d}));
    const lista=buscarCatalogo('', '', 6, grade);
    expect(lista.length).toBeGreaterThan(10);
    expect(lista.every(a=>compat.includes(a.disciplina)||['Biologia','Química','Física','Literatura','Produção Textual'].includes(a.disciplina))).toBe(true);
    expect(lista.every(a=>!a.anos||a.anos.includes(6))).toBe(true);
    expect(buscarCatalogo('', 'Matemática',6,grade).every(a=>a.disciplina==='Matemática')).toBe(true);
  });

  it('oferece escolha ao consultar uma disciplina ampla e não confunde temas desconhecidos',()=>{
    expect(buscarCatalogo('matemática').length).toBeGreaterThan(10);
    expect(buscarAulaCatalogo('matemática')).toBeNull();
    expect(buscarCatalogo('xadrez no planeta de gelatina')).toEqual([]);
    expect(buscarCatalogo('fotossíntese','Matemática')).toEqual([]);
    expect(buscarAulaCatalogo('')).toBeNull();
  });

  it('mantém conteúdo novo autoral, questões corrigidas e flashcards completos',()=>{
    expect(catalogoNovasAulas.length).toBeGreaterThanOrEqual(60);
    for(const a of catalogoNovasAulas){
      expect(a.fonte).toBe('Central de Estudos · conteúdo autoral');
      expect(a.conceito.length).toBeGreaterThan(40);
      expect(a.exemplo.length).toBeGreaterThan(15);
      expect(a.aprofundar.length).toBeGreaterThan(15);
      expect(a.questoes).toHaveLength(3);
      for(const q of a.questoes){
        expect(q).toHaveLength(4);
        expect(q.every(x=>typeof x==='string'&&!!x.trim())).toBe(true);
        expect(q[1]).not.toBe(q[2]);
      }
      expect(a.cartoes).toHaveLength(3);
    }
    expect(portaisEducacionais.every(p=>p.url.startsWith('https://') && !p.url.includes('wikipedia'))).toBe(true);
  });
});
