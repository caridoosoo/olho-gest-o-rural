begin;

with data(code, name, items) as (values
('1.0','REBANHO',array['Nutrição','Sal Mineral (Nutribem 60)','Sal Comum','Concentrados','Proteinados','Rações','Sal mineral caprinos']),
('2.0','Produtos Veterinários',array['Vacinas Interotoximia','Vacina Brucelose','Vacinas Aftosa','Vermífugo','Medicamentos bovinos','Brincos identificadores']),
('3.0','Fornecedores/Cotações',array['Fornecedor 1','Fornecedor 2','Fornecedor 3','Fornecedor 4','Fornecedor 5']),
('4.0','PASTAGENS',array['Herbicida Picloran','Herbicida Fluoxipir','Herbicida Triclopir','Herbicida 2,4 D','Óleo mineral (Age fix)','MAP','Ureia']),
('5.0','Controle de Pragas',array['Combate Manual','Combate Biológico','Combate Químico','Outros Produtos']),
('6.0','Laboratório',array['Materiais','Outros Produtos']),
('7.0','Suplementação Mineral',array['Sal mineral bovino','Sal mineral caprino','Proteinado','Outros suplementos']),
('8.0','Cercas',array['Cerqueiro','Estacas','Arame','Ferrolho','Aceiro','Porteiras']),
('9.0','Financiamento',array['Parcelas','Juros','Amortização','Outros']),
('10.0','TRANSPORTE',array['Frete bovinos','Combustível veículo','Manutenção veículo','Outros transportes']),
('11.0','MÁQUINAS',array['Manutenção de Máquinas','Trator MF 292','Peças','Pulverizador','Michigan 55A']),
('12.0','COMBUSTÍVEIS E LUBRIFICANTES',array['Óleo Diesel S10','Gasolina','Óleo Diesel S500','Óleo Queimado','Lubrificantes']),
('13.0','Adubação/Calagem/Gessagem',array['Calcário','Gesso','Adubo NPK','Ureia','Outros adubos']),
('14.0','SERVIÇOS DIVERSOS',array['Serviços gerais','Mão de obra terceirizada','Outros']),
('15.0','RECURSOS HUMANOS',array['Salários','Encargos','Benefícios','Outros']),
('16.0','MAPAS',array['Levantamento topográfico','Imagens aéreas','Outros']),
('17.0','Internet/Energia',array['Energia elétrica','Internet','Telefonia']),
('18.0','Preço de Animais',array['Compra de bovinos','Venda de bovinos','Outros']),
('19.0','PARCERIAS',array['Parceiro 1','Parceiro 2','Outros']),
('20.0','ASSESSORIAS E CONSULTORIAS',array['Consultoria agronômica','Consultoria veterinária','Outros']),
('21.0','IMPOSTOS E TAXAS',array['ITR','SNCR','Taxas diversas']),
('22.0','Dados Fazenda',array['Informações gerais']),
('23.0','Nascimento/Pesagem/Perdas',array['Nascimentos','Pesagens','Mortalidade','Perdas']),
('24.0','RATEIO ADMINISTRATIVO',array['Administrativo geral']),
('25.0','SUPRIMENTO DE CAIXA',array['Suprimentos gerais']),
('26.0','DESPESAS DIVERSAS',array['Alimentação','Hospedagem','Materiais escritório','Outros']),
('27.0','MOVIMENTAÇÃO DO REBANHO / Lucro',array['Entradas','Saídas','Lucro bruto','Lucro líquido'])
), inserted as (
  insert into public.finance_categories (code, name, is_system)
  select code, name, true from data
  on conflict (code) where farm_id is null do update set name=excluded.name, updated_at=now()
  returning id, code
)
insert into public.finance_category_items (category_id, name, is_custom)
select c.id, item_name, false
from data d join public.finance_categories c on c.code=d.code and c.farm_id is null
cross join lateral unnest(d.items) item_name
on conflict (category_id, (lower(name))) where farm_id is null do nothing;

commit;
