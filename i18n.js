// Todo texto da interface, em pt e en. Chave que faltar em en cai no pt.
const I18N = {
  pt: {
    sub: 'o petróleo e o gás do Brasil, camada por camada',
    casa: 'Voltar ao Brasil',
    sem_gl: 'Este navegador não abriu o WebGL, que o mapa usa para desenhar. Tente outro navegador ou ative a aceleração de hardware.',
    gl_perdido: 'O WebGL parou, em geral por falta de memória no aparelho. Recarregue para voltar ao mapa.', recarregar: 'Recarregar',
    aves_em: 'registros de aves em', f_especie: 'espécie', f_mes: 'mês', f_n: 'indivíduos', f_conjunto: 'conjunto de dados',
    tour_bt: '▶ Tour', tour_rot: 'Tour de 2 minutos', sobre_bt: 'Sobre', som_bt: 'Som do mapa (M)', lingua: 'Idioma',
    notas: `<h3>Sobre este mapa</h3>
<p>Tudo o que a ANP publica nos seus geoserviços de exploração e produção, abastecimento e infraestrutura, num mapa só, sem as camadas repetidas que a fonte publica com vários nomes.</p>
<h4>O que cada camada diz</h4>
<ul><li><b>Poços</b>: o cadastro da ANP (<span data-n="pocos"></span>). O tamanho é o petróleo produzido de jul/2005 a dez/2023, a série por poço que a ANP publica.</li>
<li><b>Campos</b>: a cor é o petróleo por dia, na média de <span data-janela="campos"></span>. O volume das áreas de acordo (0,8% do total) não entra em campo nenhum.</li>
<li><b>Incidentes</b>: o que as empresas comunicaram à ANP desde 2012, na posição que elas informaram. A maioria é parada de emergência ou quase acidente: mais pontos pode ser mais comunicação, não mais perigo.</li>
<li><b>Gás e eletricidade</b>: termelétricas, entrega, compressão e distribuição do mapa da EPE; a rede de distribuição tem detalhe desigual entre os estados.</li>
<li><b>Plataformas</b>: só as 183 unidades em operação; as desativadas não estão na fonte.</li>
<li><b>Leilões</b>: todas as rodadas, numa camada com ano e regime. A Rodada Zero (1998) não foi leilão: foram as áreas que a Petrobras já tinha, concedidas com dispensa de licitação.</li>
<li><b>Royalties</b>: royalties e participação especial pagos aos municípios, <span data-janela></span>. A ANP não publica de qual campo sai cada pagamento: o arco parte do centro da produção confrontante ao estado.</li></ul>
<h4>Fontes</h4>
<p>ANP: geoserviços (camadas), produção de petróleo e gás por poço, royalties e participação especial. EPE: gás e termelétricas. IBGE: limites estaduais e municipais e sedes. Aves: ocorrências do <a href="https://www.gbif.org" target="_blank" rel="noopener">GBIF.org</a>, com a licença de cada conjunto de dados (CC0 ou CC BY), de museus, monitoramentos de praia e observadores.</p>
<p>Código e método: <a href="https://github.com/rafapolo/petroleo" target="_blank" rel="noopener">github.com/rafapolo/petroleo</a></p>`,
    leiloes_ate: 'blocos arrematados até', concessao: 'concessão', partilha: 'partilha', cessao: 'cessão onerosa',
    fonte: 'Dados: ANP (geoserviços, produção por poço, royalties), EPE, IBGE e GBIF.org.', ver_filme: '▶ ver o filme (2 min)',
    feicoes: 'feições', municipios: 'municípios', nenhum: 'nada aqui', recebeu: 'recebeu',
    de_total: 'do total pago a municípios',
    fluxo_nota: 'A ANP publica quanto cada município recebe, não de qual campo: o arco sai do centro da produção confrontante ao estado.',
    f_nome: 'nome', f_operador: 'operador', f_operadora: 'operadora', f_campo: 'campo', f_bacia: 'bacia', f_tm: 'terra/mar',
    f_tipo: 'tipo', f_categoria: 'categoria', f_situacao: 'situação', f_ano: 'ano', f_prof: 'profundidade (m)',
    f_lamina: 'lâmina d’água (m)', f_bbl: 'petróleo 2005–2023 (bbl)', f_gas: 'gás 2005–2023 (mil m³)', f_ultimo: 'produziu até',
    f_dono: 'proprietária', f_bbl_dia: 'petróleo (bbl/dia)', f_gas_dia: 'gás (mil m³/dia)', f_campos: 'campos atendidos',
    f_etapa: 'etapa', f_fluido: 'fluido', f_ambiente: 'ambiente', f_descoberta: 'descoberta', f_inicio: 'início da produção',
    f_pre_sal: 'pré-sal', f_rodada: 'rodada', f_rotulo: 'leilão', f_regime: 'regime', f_projeto: 'projeto',
    f_tecnologia: 'tecnologia', f_km2: 'área (km²)', f_classe: 'classe', f_km: 'extensão (km)', f_pol: 'diâmetro (pol)',
    f_empresa: 'empresa', f_municipio: 'município', f_uf: 'UF', f_m3: 'capacidade (m³)', f_capacidade: 'capacidade',
    f_bpd: 'capacidade (barris/dia)', f_sigla: 'sigla', f_materia: 'matéria-prima', f_m3_dia: 'capacidade (m³/dia)',
    f_bandeira: 'bandeira', f_suspensao: 'suspensão', f_royalties: 'royalties (R$)', f_pe: 'participação especial (R$)',
    f_total: 'total (R$)', f_rank: 'posição',
    inc_fogo: 'fogo e explosão', inc_pessoas: 'feridos e mortes', inc_vazamento: 'vazamentos', inc_poco: 'poço e barreiras', inc_queda: 'queda e colisão', inc_parada: 'parada de emergência', inc_outro: 'outros',
    f_cat: 'categoria', f_det: 'tipos informados', f_grav: 'gravidade', f_mortes: 'mortes', f_feridos: 'feridos graves', f_combustivel: 'combustível', f_mw: 'potência (MW)', f_segmento: 'segmento', f_mmm3d: 'vazão (milhões m³/dia)',
    sim: 'sim', nao: 'não', M: 'mar', T: 'terra',
    gas_transporte: 'gasoduto de transporte', gas_escoamento: 'gasoduto de escoamento', oleo_transporte: 'oleoduto de transporte',
    oleo_transferencia: 'oleoduto de transferência', oleo_escoamento: 'oleoduto de escoamento',
  },
  en: {
    sub: 'Brazil’s oil and gas, layer by layer',
    casa: 'Back to Brazil',
    sem_gl: 'This browser could not start WebGL, which the map needs to draw. Try another browser or turn on hardware acceleration.',
    gl_perdido: 'WebGL stopped, usually because the device ran out of memory. Reload to get the map back.', recarregar: 'Reload',
    aves_em: 'bird records in', f_especie: 'species', f_mes: 'month', f_n: 'individuals', f_conjunto: 'dataset',
    tour_bt: '▶ Tour', tour_rot: '2-minute tour', sobre_bt: 'About', som_bt: 'Map sound (M)', lingua: 'Language',
    notas: `<h3>About this map</h3>
<p>Everything ANP, Brazil’s oil regulator, publishes in its exploration & production, supply and infrastructure geoservices, in one map, without the repeated layers the source publishes under several names.</p>
<h4>What each layer says</h4>
<ul><li><b>Wells</b>: ANP’s registry (<span data-n="pocos"></span>). Size is the oil produced from Jul 2005 to Dec 2023, the per-well series ANP publishes.</li>
<li><b>Fields</b>: colour is oil per day, averaged over <span data-janela="campos"></span>. Output of unitised uncontracted areas (0.8% of the total) is not assigned to any field.</li>
<li><b>Incidents</b>: what companies reported to ANP since 2012, at the position they gave. Most are emergency shutdowns or near misses: more dots can mean more reporting, not more danger.</li>
<li><b>Gas & power</b>: power plants, delivery points, compressors and distribution from EPE’s map; distribution detail varies by state.</li>
<li><b>Platforms</b>: only the 183 units in operation; decommissioned ones are not in the source.</li>
<li><b>Licensing rounds</b>: every round, in one layer with year and regime. Round Zero (1998) was not an auction: it granted Petrobras the areas it already held, without bidding.</li>
<li><b>Royalties</b>: royalties and special participation paid to municipalities, <span data-janela></span>. ANP does not publish which field each payment comes from: each arc starts at the centre of the production off the state’s coast.</li></ul>
<h4>Sources</h4>
<p>ANP: geoservices (layers), oil and gas production per well, royalties and special participation. EPE: gas and power plants. IBGE: state and municipal boundaries and seats. Birds: occurrences from <a href="https://www.gbif.org" target="_blank" rel="noopener">GBIF.org</a>, under each dataset’s licence (CC0 or CC BY), from museums, beach monitoring and observers.</p>
<p>Code and method: <a href="https://github.com/rafapolo/petroleo" target="_blank" rel="noopener">github.com/rafapolo/petroleo</a></p>`,
    leiloes_ate: 'blocks awarded up to', concessao: 'concession', partilha: 'production sharing', cessao: 'transfer of rights',
    fonte: 'Data: ANP (geoservices, production per well, royalties), EPE, IBGE and GBIF.org.', ver_filme: '▶ watch the film (2 min)',
    feicoes: 'features', municipios: 'municipalities', nenhum: 'nothing here', recebeu: 'received',
    de_total: 'of everything paid to municipalities',
    fluxo_nota: 'ANP publishes how much each municipality receives, not from which field: each arc starts at the centre of the production off its state.',
    f_nome: 'name', f_operador: 'operator', f_operadora: 'operator', f_campo: 'field', f_bacia: 'basin', f_tm: 'land/sea',
    f_tipo: 'type', f_categoria: 'category', f_situacao: 'status', f_ano: 'year', f_prof: 'depth (m)',
    f_lamina: 'water depth (m)', f_bbl: 'oil 2005–2023 (bbl)', f_gas: 'gas 2005–2023 (thousand m³)', f_ultimo: 'produced until',
    f_dono: 'owner', f_bbl_dia: 'oil (bbl/day)', f_gas_dia: 'gas (thousand m³/day)', f_campos: 'fields served',
    f_etapa: 'stage', f_fluido: 'fluid', f_ambiente: 'setting', f_descoberta: 'discovered', f_inicio: 'production start',
    f_pre_sal: 'pre-salt', f_rodada: 'round', f_rotulo: 'auction', f_regime: 'regime', f_projeto: 'project',
    f_tecnologia: 'technology', f_km2: 'area (km²)', f_classe: 'class', f_km: 'length (km)', f_pol: 'diameter (in)',
    f_empresa: 'company', f_municipio: 'municipality', f_uf: 'state', f_m3: 'capacity (m³)', f_capacidade: 'capacity',
    f_bpd: 'capacity (barrels/day)', f_sigla: 'code', f_materia: 'feedstock', f_m3_dia: 'capacity (m³/day)',
    f_bandeira: 'brand', f_suspensao: 'suspension', f_royalties: 'royalties (R$)', f_pe: 'special participation (R$)',
    f_total: 'total (R$)', f_rank: 'rank',
    inc_fogo: 'fire and explosion', inc_pessoas: 'injuries and deaths', inc_vazamento: 'spills and leaks', inc_poco: 'well and barriers', inc_queda: 'drops and collisions', inc_parada: 'emergency shutdown', inc_outro: 'other',
    f_cat: 'category', f_det: 'reported types', f_grav: 'severity', f_mortes: 'deaths', f_feridos: 'serious injuries', f_combustivel: 'fuel', f_mw: 'capacity (MW)', f_segmento: 'segment', f_mmm3d: 'flow (million m³/day)',
    v_leve: 'minor', v_moderado: 'moderate', v_grave: 'serious', 'v_em operação': 'operating', v_prevista: 'planned', v_Existente: 'existing', v_Previsto: 'planned', v_Indicativo: 'indicative',
    sim: 'yes', nao: 'no', M: 'sea', T: 'land',
    gas_transporte: 'gas transmission pipeline', gas_escoamento: 'gas gathering pipeline', oleo_transporte: 'oil transport pipeline',
    oleo_transferencia: 'oil transfer pipeline', oleo_escoamento: 'oil gathering pipeline',
  },
};
// português por padrão; inglês só com ?lang=en (o link fica compartilhável no idioma de quem mandou)
const LINGUA = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pt';
const LOC = LINGUA === 'pt' ? 'pt-BR' : 'en-US';
function t(k) { return (I18N[LINGUA] && I18N[LINGUA][k]) ?? I18N.pt[k] ?? k; }
document.documentElement.lang = LOC;
