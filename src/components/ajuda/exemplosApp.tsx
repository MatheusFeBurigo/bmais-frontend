// Réplicas do App do auditor (Bloco 2 > App do auditor, 14/12/2026), usadas nos "como fazer" da Ajuda.
//
// O App é outro projeto (o do médico e do enfermeiro, no celular): nada dele é importado aqui. As telas são redesenhadas
// com marcação própria e uma cópia curta dos estilos do App (cores, topo, listas, cartões, abas embaixo, folhas), com as
// classes trocadas para o prefixo ax- e presas à classe .ajapp, para não vazar no portal (o portal já tem classes ag-,
// mono...). Tema claro, desenhado num celular de 390 px. Mudou o App? Confira a réplica.
//
// Nomes, senhas, hospitais e valores inventados: nenhum dado real entra na documentação. O relógio da réplica é
// segunda, 14/12/2026, 10:20.
import type { ReactNode } from 'react'

type Marcas<K extends string> = { marcas?: Partial<Record<K, number>> }

const ESTILOS = `
.ajapp{--ax-s:#FFFFFF;--ax-ln:#E4E8EE;--ax-mu:#647589;--ax-so:#EEF2F7;position:relative;display:flex;flex-direction:column;width:100%;overflow:hidden;border-radius:30px;background:#F2F4F8;color:#0D1B2A;font-family:"Geist",system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.45;text-align:left;box-shadow:0 0 0 1px #D1D8E1,0 10px 30px rgba(13,27,42,.10)}
.ajapp *{box-sizing:border-box}
.ajapp b{font-weight:600}
.ajapp .ax-i{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.ajapp .ax-mono{font-family:"Geist Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.ajapp .ax-sp{flex:1}
.ajapp .ax-g [data-aj-alvo],.ajapp .ax-g[data-aj-alvo]{outline-offset:-2px}

.ajapp .ax-head{flex:none;padding:12px 20px 12px;background:var(--ax-s);box-shadow:0 1px 0 var(--ax-ln)}
.ajapp .ax-head.hoje{padding-bottom:18px}
.ajapp .ax-bar{display:flex;align-items:center;gap:10px}
.ajapp .ax-marca{display:flex;align-items:center;gap:9px}
.ajapp .ax-marca i{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:linear-gradient(135deg,#2E86E1,#0F4D9E);color:#fff;font-style:normal;font-weight:700;font-size:14px}
.ajapp .ax-marca b{display:block;font-size:14px;line-height:1.1}
.ajapp .ax-marca small{display:block;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ax-mu)}
.ajapp .ax-tit{font-size:20px;font-weight:650;letter-spacing:-.01em}
.ajapp .ax-botoes{display:flex;align-items:center;gap:10px;border-radius:12px}
.ajapp .ax-sino{position:relative;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--ax-so)}
.ajapp .ax-sino i{position:absolute;top:5px;right:5px;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:#F05467;color:#fff;font-size:10.5px;font-style:normal;font-weight:700;display:grid;place-items:center;line-height:1}
.ajapp .ax-sino.ag i{background:#2A7FDB}
.ajapp .ax-eu{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#155CA8;color:#fff;font-weight:650;font-size:13.5px}
.ajapp .ax-back{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--ax-so)}
.ajapp .ax-ola{margin-top:16px}
.ajapp .ax-ola b{display:block;font-size:24px;font-weight:700;letter-spacing:-.025em;line-height:1.1}
.ajapp .ax-ola span{display:block;margin-top:6px;font-size:14px;color:var(--ax-mu)}
.ajapp .ax-pgh{flex:none;display:flex;align-items:center;gap:8px;padding:12px;background:var(--ax-s);box-shadow:0 1px 0 var(--ax-ln)}
.ajapp .ax-pgh b{display:block;font-size:17px;font-weight:650}
.ajapp .ax-pgh small{display:block;font-size:12.5px;color:var(--ax-mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.ajapp .ax-cont{flex:1;min-height:0;overflow:hidden;padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px}
.ajapp .ax-cont > *{flex-shrink:0}
.ajapp .ax-sec{margin:8px 4px -2px;font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--ax-mu)}
.ajapp .ax-sec.frase{margin:10px 4px 0;font-size:16px;letter-spacing:-.01em;text-transform:none;color:inherit}
.ajapp .ax-nota{margin:0 4px;font-size:13px;line-height:1.4;color:var(--ax-mu)}

.ajapp .ax-nav{flex:none;padding:8px 8px 22px;background:var(--ax-s);box-shadow:0 -1px 0 var(--ax-ln)}
.ajapp .ax-nav-in{display:grid;grid-template-columns:repeat(5,1fr);border-radius:12px}
.ajapp .ax-nav-in span{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 0 2px;font-size:11px;font-weight:600;color:var(--ax-mu)}
.ajapp .ax-nav-in span.on{color:#155CA8}
.ajapp .ax-nav-in span.on::before{content:"";position:absolute;top:-8px;left:50%;width:26px;height:3px;margin-left:-13px;border-radius:0 0 3px 3px;background:#155CA8}
.ajapp .ax-nav-in em{position:absolute;top:0;left:calc(50% + 6px);min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:#E2566B;color:#fff;font-size:10.5px;font-style:normal;font-weight:700;display:grid;place-items:center}

.ajapp .ax-pgf{flex:none;display:flex;flex-direction:column;gap:8px;padding:10px 16px 22px;background:var(--ax-s);box-shadow:0 -1px 0 var(--ax-ln)}
.ajapp .ax-bts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ajapp .ax-fb{height:46px;padding:0 14px;border-radius:13px;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.ajapp .ax-fb.pri{background:#155CA8;color:#fff}
.ajapp .ax-fb.ok{background:#0E7A53;color:#fff}
.ajapp .ax-fb.sec{background:var(--ax-so)}
.ajapp .ax-fb.sm{height:38px;font-size:14px;border-radius:11px}

.ajapp .ax-seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:14px;background:var(--ax-so)}
.ajapp .ax-seg span{height:36px;border-radius:10px;display:grid;place-items:center;font-size:14px;font-weight:600;color:var(--ax-mu);white-space:nowrap}
.ajapp .ax-seg.p4 span{font-size:13px}
.ajapp .ax-seg span.on{background:var(--ax-s);color:#0D1B2A;box-shadow:0 1px 2px rgba(13,27,42,.1)}
.ajapp .ax-busca{display:flex;align-items:center;gap:8px;height:42px;padding:0 12px;border-radius:14px;background:var(--ax-s);box-shadow:inset 0 0 0 1px var(--ax-ln);color:var(--ax-mu);font-size:15px}
.ajapp .ax-busca.ft{padding-right:5px}
.ajapp .ax-busca > span:not(.ax-busca-ft){flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajapp .ax-busca-ft{width:34px;height:32px;border-radius:10px;display:grid;place-items:center}

.ajapp .ax-grupos{display:flex;flex-direction:column;gap:14px}
.ajapp .ax-g{background:var(--ax-s);border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px var(--ax-ln)}
.ajapp .ax-gh{display:flex;flex-direction:column;gap:1px;padding:12px 16px 10px;border-bottom:1px solid var(--ax-ln)}
.ajapp .ax-gh b{display:inline-flex;align-items:center;gap:4px;font-size:14.5px;font-weight:650}
.ajapp .ax-gh small{font-size:12.5px;color:var(--ax-mu)}
.ajapp .ax-gt{display:flex;align-items:center;gap:10px;min-height:54px;padding:12px 14px 12px 16px;border-bottom:1px solid var(--ax-ln)}
.ajapp .ax-gt b{flex:1;min-width:0;font-size:15px;font-weight:650}
.ajapp .ax-seta{flex:none;display:grid;place-items:center;color:var(--ax-mu)}
.ajapp .ax-seta.up{transform:rotate(180deg)}
.ajapp .ax-n{flex:none;min-width:26px;height:24px;padding:0 8px;border-radius:99px;display:grid;place-items:center;font-size:13px;font-weight:700;background:var(--ax-so);color:var(--ax-mu)}
.ajapp .ax-n.crit{background:rgba(214,51,76,.12);color:#B8283E}
.ajapp .ax-n.warn{background:rgba(224,138,11,.14);color:#92560A}
.ajapp .ax-n.cau{background:rgba(217,174,15,.16);color:#7E5F00}
.ajapp .ax-n.info{background:rgba(42,127,219,.12);color:#1F6FBE}
.ajapp .ax-l{display:flex;align-items:center;gap:12px;min-height:58px;padding:9px 14px 9px 16px;border-bottom:1px solid var(--ax-ln)}
.ajapp .ax-l:last-child{border-bottom:0}
.ajapp .ax-l > .ax-i:last-child{color:var(--ax-mu);opacity:.6}
.ajapp .ax-p{flex:none;width:8px;height:8px;border-radius:99px;background:#C4CDD8}
.ajapp .ax-p.crit{background:#D6334C}.ajapp .ax-p.warn{background:#E08A0B}.ajapp .ax-p.cau{background:#D9AE0F}
.ajapp .ax-p.ok{background:#17A673}.ajapp .ax-p.info{background:#2A7FDB}
.ajapp .ax-t{flex:1;min-width:0}
.ajapp .ax-t b{display:block;font-size:15px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajapp .ax-t small{display:block;margin-top:2px;font-size:13px;line-height:1.3;color:var(--ax-mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajapp .ax-t .ax-mono{font-size:14px;font-weight:600}
.ajapp .ax-b{flex:none;height:34px;padding:0 14px;border-radius:10px;display:grid;place-items:center;font-size:13.5px;font-weight:650;background:#155CA8;color:#fff;white-space:nowrap}
.ajapp .ax-b.ok{background:#14915F}
.ajapp .ax-q{flex:none;font-size:12px;color:var(--ax-mu);white-space:nowrap}
.ajapp .ax-q.hoje{color:#1F6FBE;font-weight:600}
.ajapp .ax-mais{display:flex;align-items:center;justify-content:center;gap:6px;height:46px;border-top:1px solid var(--ax-ln);font-size:14px;font-weight:600;color:#1F6FBE}
.ajapp .ax-vl .ax-p{align-self:flex-start;margin-top:7px}
.ajapp .ax-vl-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.ajapp .ax-vl-1,.ajapp .ax-vl-2{display:flex;align-items:center;gap:10px;min-width:0}
.ajapp .ax-vl-1 b{flex:1;min-width:0;font-size:15px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajapp .ax-vl-2 small{font-size:13px;line-height:1.3;color:var(--ax-mu);white-space:nowrap}
.ajapp .ax-vl-2 small:first-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ajapp .ax-vl-2 .ax-vl-q{flex:none;display:inline-flex;align-items:center;gap:4px}

.ajapp .ax-resumo{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;padding:6px;border-radius:20px;background:var(--ax-s);box-shadow:0 0 0 1px var(--ax-ln)}
.ajapp .ax-resumo span{position:relative;display:flex;flex-direction:column;gap:5px;padding:12px 12px 11px}
.ajapp .ax-resumo span + span::before{content:"";position:absolute;left:0;top:20%;bottom:20%;width:1px;background:var(--ax-ln)}
.ajapp .ax-resumo b{font-size:26px;font-weight:700;letter-spacing:-.03em;line-height:1}
.ajapp .ax-resumo small{font-size:12px;line-height:1.3;color:var(--ax-mu)}
.ajapp .ax-resumo .crit b{color:#C02A41}.ajapp .ax-resumo .warn b{color:#9A5B07}
.ajapp .ax-fz{background:var(--ax-s);border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px var(--ax-ln)}
.ajapp .ax-fz-s + .ax-fz-s{border-top:1px solid var(--ax-ln)}
.ajapp .ax-fz-h{display:flex;align-items:center;gap:10px;min-height:58px;padding:12px 14px 12px 16px}
.ajapp .ax-fz-s.on .ax-fz-h{border-bottom:1px solid var(--ax-ln)}
.ajapp .ax-fz-h b{flex:1;min-width:0;font-size:15px;font-weight:650}
.ajapp .ax-fz-i,.ajapp .ax-fz-n{--c:#1F6FBE;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent)}
.ajapp .ax-fz-i{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center}
.ajapp .ax-fz-n{flex:none;min-width:26px;height:24px;padding:0 8px;border-radius:99px;display:grid;place-items:center;font-size:12.5px;font-weight:700}
.ajapp .ax-fz-i.crit,.ajapp .ax-fz-n.crit{--c:#C02A41}
.ajapp .ax-fz-i.warn,.ajapp .ax-fz-n.warn{--c:#B0660A}

.ajapp .ax-card{background:var(--ax-s);border-radius:18px;padding:14px 16px;box-shadow:0 1px 2px rgba(13,27,42,.06),0 0 0 1px var(--ax-ln)}
.ajapp .ax-l1{display:flex;align-items:center;gap:8px}
.ajapp .ax-l1 > b{flex:1;min-width:0;font-size:17px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ajapp .ax-l2{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:13px;color:var(--ax-mu)}
.ajapp .ax-chip{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:99px;font-size:12.5px;font-weight:600;white-space:nowrap;background:var(--ax-so);color:var(--ax-mu)}
.ajapp .ax-chip .ax-i{stroke-width:2.1}
.ajapp .ax-chip.ok{background:#DDF2E7;color:#0B6B48}.ajapp .ax-chip.warn{background:#FCEBD3;color:#8A5306}
.ajapp .ax-chip.crit{background:#FBE1E6;color:#B4243A}.ajapp .ax-chip.info{background:#E3EEFB;color:#0F4F94}
.ajapp .ax-chips{display:flex;gap:6px;flex-wrap:wrap}
.ajapp .ax-dl{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin:12px 0 0;border-radius:6px}
.ajapp .ax-dl dt{font-size:12px;color:var(--ax-mu)}
.ajapp .ax-dl dd{margin:1px 0 0;font-size:14px;font-weight:600}
.ajapp .ax-hlink{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:var(--ax-s);box-shadow:inset 0 0 0 1px var(--ax-ln)}
.ajapp .ax-hlink > span{flex:1;min-width:0}
.ajapp .ax-hlink b{display:block;font-size:14.5px}
.ajapp .ax-hlink small{display:block;font-size:12.5px;color:var(--ax-mu)}
.ajapp .ax-hlink > .ax-i{color:var(--ax-mu)}
.ajapp .ax-mini{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ajapp .ax-mini div{padding:12px 14px;border-radius:16px;background:var(--ax-s);box-shadow:0 0 0 1px var(--ax-ln)}
.ajapp .ax-mini b{display:block;font-size:19px;font-weight:650;letter-spacing:-.02em}
.ajapp .ax-mini small{display:block;font-size:12.5px;line-height:1.35;color:var(--ax-mu)}
.ajapp .ax-ev{display:flex;align-items:flex-start;gap:10px;padding:7px 0}
.ajapp .ax-ev > span{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;flex:none;background:var(--ax-so)}
.ajapp .ax-ev b{display:block;font-size:14px}
.ajapp .ax-ev small{display:block;font-size:12.5px;color:var(--ax-mu)}
.ajapp .ax-fab{position:absolute;right:18px;bottom:96px;height:52px;padding:0 18px;border-radius:16px;display:flex;align-items:center;gap:8px;background:#155CA8;color:#fff;font-size:15px;font-weight:600;box-shadow:0 10px 24px rgba(21,92,168,.35)}

.ajapp .ax-rw-topo{display:flex;flex-direction:column;gap:8px;padding:2px 2px 0;border-radius:8px}
.ajapp .ax-trilha{display:flex;gap:6px}
.ajapp .ax-traco{flex:1;height:6px;border-radius:9px;background:var(--ax-so)}
.ajapp .ax-traco.feito{background:#1BAF7A}.ajapp .ax-traco.agora{background:#0F2D52}
.ajapp .ax-rw-info{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;font-weight:600;color:var(--ax-mu)}
.ajapp .ax-rw-info span:last-child{font-weight:500}
.ajapp .ax-rw-tit{margin:6px 4px 0;font-size:21px;font-weight:650;letter-spacing:-.01em}
.ajapp .ax-rw-sub{margin:-8px 4px 4px;font-size:13px;color:var(--ax-mu)}
.ajapp .ax-campo{display:flex;flex-direction:column;gap:10px;border-radius:8px}
.ajapp .ax-campo-h{display:flex;align-items:center;gap:8px;margin:0 2px}
.ajapp .ax-campo-h b{font-size:15px;font-weight:650}
.ajapp .ax-tag{font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:2px 7px;border-radius:99px;background:var(--ax-so);color:var(--ax-mu)}
.ajapp .ax-tag.obr{background:#E3EEFB;color:#155CA8}
.ajapp .ax-ajuda{margin:-6px 2px 0;font-size:13px;line-height:1.4;color:var(--ax-mu)}
.ajapp .ax-in{display:flex;align-items:center;width:100%;min-height:48px;padding:0 14px;border-radius:12px;border:1.5px solid var(--ax-ln);background:var(--ax-s);font-size:16px}
.ajapp .ax-in.texto{display:block;padding:12px 14px;font-size:15px;line-height:1.5}
.ajapp .ax-in.foco{border-color:#1F6FBE}
.ajapp .ax-in .ax-i{margin-left:auto;color:var(--ax-mu)}
.ajapp .ax-pego{display:flex;align-items:center;gap:12px;padding:10px 8px 10px 10px;border-radius:14px;background:#E3EEFB;color:#0F3F75}
.ajapp .ax-pego > span{flex:1;min-width:0;font-size:14.5px;font-weight:550}
.ajapp .ax-cod{flex:none;min-width:62px;padding:6px 8px;border-radius:9px;background:#155CA8;color:#fff;font-size:13px;font-weight:700;text-align:center}
.ajapp .ax-tira{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:none;background:rgba(21,92,168,.14);color:#155CA8}
.ajapp .ax-rw-nav{display:flex;gap:8px}
.ajapp .ax-rw-nav .ax-fb.sec{flex:none;padding:0 16px 0 10px}
.ajapp .ax-rw-nav .ax-fb.pri{flex:1}

.ajapp .ax-veu{position:absolute;inset:0;z-index:2;background:rgba(6,16,29,.42)}
.ajapp .ax-folha{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;flex-direction:column;gap:12px;padding:10px 20px 24px;border-radius:26px 26px 0 0;background:var(--ax-s)}
.ajapp .ax-alca{width:40px;height:5px;margin:0 auto 4px;border-radius:9px;background:var(--ax-ln)}
.ajapp .ax-folha-t{font-size:19px;font-weight:650}
.ajapp .ax-folha p{margin:0;font-size:14px;line-height:1.45;color:var(--ax-mu)}
.ajapp .ax-rot{display:flex;flex-direction:column;gap:6px;font-size:13.5px;font-weight:600}
.ajapp .ax-rot .ax-in{border-radius:13px;font-weight:400}
.ajapp .ax-cx{padding:10px 12px;border-radius:13px;box-shadow:inset 0 0 0 1.5px var(--ax-ln)}
.ajapp .ax-cx b{display:block;font-size:14px}
.ajapp .ax-cx p{margin-top:3px;font-size:13.5px}
.ajapp .ax-form{display:flex;flex-direction:column;gap:12px;border-radius:8px}

.ajapp .ax-lab{margin-bottom:-4px;font-size:13px;font-weight:600}
.ajapp .ax-ag-cab small{display:block;margin-top:2px;font-size:13px;color:var(--ax-mu)}
.ajapp .ax-ag-lista{display:flex;flex-direction:column;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px var(--ax-ln)}
.ajapp .ax-ag-item{display:flex;align-items:center;gap:10px;padding:10px 12px}
.ajapp .ax-ag-i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;background:#E3EEFB;color:#155CA8}
.ajapp .ax-ag-t{flex:1;min-width:0}
.ajapp .ax-ag-t b{display:block;font-size:14.5px}
.ajapp .ax-ag-t small{display:block;font-size:12px;color:var(--ax-mu)}
.ajapp .ax-ag-hora{display:inline-flex;align-items:center;gap:4px;flex:none;padding:4px 8px;border-radius:99px;font-size:12.5px;font-weight:650;background:#E3EEFB;color:#155CA8}
.ajapp .ax-ag-item > .ax-i:last-child{color:var(--ax-mu)}
.ajapp .ax-vazio{margin:0;font-size:13.5px;color:var(--ax-mu)}
.ajapp .ax-esc{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 14px 8px 10px;border-radius:14px;background:var(--ax-s);box-shadow:inset 0 0 0 1.5px var(--ax-ln)}
.ajapp .ax-esc > span:nth-child(2){flex:1;color:var(--ax-mu)}
.ajapp .ax-esc > .ax-i{color:var(--ax-mu)}
.ajapp .ax-esc-i{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none;background:#E3EEFB;color:#155CA8}
.ajapp .ax-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.ajapp .ax-cal-h{text-align:center;font-size:12px;font-weight:600;color:var(--ax-mu)}
.ajapp .ax-dia{position:relative;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--ax-s);box-shadow:inset 0 0 0 1px var(--ax-ln);font-size:14.5px;font-weight:600}
.ajapp .ax-dia.fds{color:var(--ax-mu)}
.ajapp .ax-dia.vis{background:#DCF2E8;color:#0B6B48;box-shadow:inset 0 0 0 1.5px #6CC4A0}
.ajapp .ax-dia.agv{background:#1BAF7A;color:#fff;box-shadow:none}
.ajapp .ax-dia.tem::after{content:"";position:absolute;left:50%;bottom:6px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:#1F6FBE}
.ajapp .ax-dia.hoje{font-weight:800;outline:2px solid #1F6FBE;outline-offset:2px}
`

// Os ícones do App (o mesmo traço), só os usados aqui.
const ICONES: Record<string, ReactNode> = {
  casa: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>,
  chave: <><circle cx="8" cy="15" r="4" /><path d="M10.8 12.2 20 3" /><path d="M17 6l3 3" /><path d="M14.5 8.5l2 2" /></>,
  doc: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /><path d="M10 13h6M10 17h6" /></>,
  estetoscopio: <><path d="M6 3v6a5 5 0 0 0 10 0V3" /><path d="M11 14v2a4 4 0 0 0 8 0v-1" /><circle cx="19" cy="13" r="2" /></>,
  cal: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  sino: <><path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4l2-2z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  chev: <path d="M6 9l6 6 6-6" />,
  chevr: <path d="M9 6l6 6-6 6" />,
  chevl: <path d="M15 6l-6 6 6 6" />,
  ok: <path d="M5 12.5l4.5 4.5L19 7" />,
  relogio: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  busca: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  filtro: <><path d="M4 7h9M17 7h3" /><circle cx="15" cy="7" r="2" /><path d="M4 17h3M11 17h9" /><circle cx="9" cy="17" r="2" /></>,
  lapis: <><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z" /><path d="M14.5 7.5l2 2" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  predio: <><path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16" /><path d="M15 9h4a1 1 0 0 1 1 1v11" /><path d="M8 8h3M9.5 6.5v3" /><path d="M8 13h3M8 17h3" /><path d="M2 21h20" /></>,
  enviar: <path d="M4 12 20 4l-6 16-2.5-6.5L4 12z" />,
  pausa: <><circle cx="12" cy="12" r="9" /><path d="M10 9v6M14 9v6" /></>,
  x: <path d="M6 6l12 12M18 6 6 18" />,
}

function Ic({ n, s = 18 }: { n: string; s?: number }) {
  return <svg className="ax-i" viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">{ICONES[n]}</svg>
}

// ── Peças do App ──────────────────────────────────────────────────────────────

/** O celular: a tela do App com os estilos copiados. */
function Celular({ altura = 800, children }: { altura?: number; children: ReactNode }) {
  return (
    <div className="ajapp" style={{ height: altura }}>
      <style>{ESTILOS}</style>
      {children}
    </div>
  )
}

/** Os botões do topo: Minha agenda (o número são os pacientes da visita de hoje sem relatório), o sino e Minha conta. */
function Botoes({ eu, agenda, sino, marca }: { eu: string; agenda: number; sino: number; marca?: number }) {
  return (
    <span className="ax-botoes" data-aj-alvo={marca}>
      <span className="ax-sino ag"><Ic n="cal" s={20} />{agenda ? <i>{agenda}</i> : null}</span>
      <span className="ax-sino"><Ic n="sino" s={20} />{sino ? <i>{sino}</i> : null}</span>
      <span className="ax-eu">{eu}</span>
    </span>
  )
}

/** O topo das abas que não são a Hoje: voltar, o título e os botões. */
function TopoAba({ titulo, eu, agenda = 0, sino = 0 }: { titulo: string; eu: string; agenda?: number; sino?: number }) {
  return (
    <header className="ax-head">
      <div className="ax-bar">
        <span className="ax-back"><Ic n="chevl" s={22} /></span>
        <b className="ax-tit">{titulo}</b>
        <span className="ax-sp" />
        <Botoes eu={eu} agenda={agenda} sino={sino} />
      </div>
    </header>
  )
}

/** O topo de uma página aberta por cima da aba (paciente, senha, fechamento...). */
function TopoPagina({ titulo, sub }: { titulo: string; sub: string }) {
  return (
    <header className="ax-pgh">
      <span className="ax-back"><Ic n="chevl" s={22} /></span>
      <div style={{ minWidth: 0 }}><b>{titulo}</b><small>{sub}</small></div>
    </header>
  )
}

const ABAS: [string, string, string][] = [
  ['hoje', 'Hoje', 'casa'], ['senhas', 'Validação de senhas', 'chave'], ['contas', 'Contas', 'doc'],
  ['visitas', 'Visitas', 'estetoscopio'], ['mes', 'Meu mês', 'cal'],
]

/** As abas embaixo, com o número do que está pendente em cada uma. */
function Abas({ ativa, n = {}, marca }: { ativa: string; n?: Record<string, number>; marca?: number }) {
  return (
    <nav className="ax-nav">
      <div className="ax-nav-in" data-aj-alvo={marca}>
        {ABAS.map(([id, t, ic]) => (
          <span key={id} className={id === ativa ? 'on' : undefined}>
            <Ic n={ic} s={22} />{t}{n[id] ? <em>{n[id]}</em> : null}
          </span>
        ))}
      </div>
    </nav>
  )
}

function Seg({ opcoes, ativa, quatro, marca }: { opcoes: string[]; ativa: number; quatro?: boolean; marca?: number }) {
  return (
    <div className={`ax-seg${quatro ? ' p4' : ''}`} data-aj-alvo={marca}>
      {opcoes.map((o, j) => <span key={o} className={j === ativa ? 'on' : undefined}>{o}</span>)}
    </div>
  )
}

function Busca({ texto, filtro, marca }: { texto: string; filtro?: boolean; marca?: number }) {
  return (
    <div className={`ax-busca${filtro ? ' ft' : ''}`} data-aj-alvo={marca}>
      <Ic n="busca" s={17} /><span>{texto}</span>
      {filtro && <span className="ax-busca-ft"><Ic n="filtro" s={18} /></span>}
    </div>
  )
}

/** Uma linha da lista: o ponto da situação, duas linhas de texto e, à direita, um botão, uma etiqueta ou a seta. */
function Linha({ tom = '', titulo, sub, fim, marca }: {
  tom?: string; titulo: ReactNode; sub?: ReactNode; fim?: ReactNode; marca?: number
}) {
  return (
    <div className="ax-l" data-aj-alvo={marca}>
      <i className={`ax-p ${tom}`} />
      <span className="ax-t"><b>{titulo}</b>{sub ? <small>{sub}</small> : null}</span>
      {fim ?? <Ic n="chevr" s={16} />}
    </div>
  )
}

/** Um grupo que abre e fecha (Visitas e Senhas), aberto. */
function GrupoAbre({ tom, titulo, n, marca, children }: { tom: string; titulo: string; n: number; marca?: number; children: ReactNode }) {
  return (
    <section className="ax-g">
      <div className="ax-gt" data-aj-alvo={marca}>
        <i className={`ax-p ${tom}`} /><b>{titulo}</b><span className={`ax-n ${tom}`}>{n}</span>
        <span className="ax-seta up"><Ic n="chev" s={18} /></span>
      </div>
      {children}
    </section>
  )
}

function Chip({ t, tom = '', ic }: { t: string; tom?: string; ic?: string }) {
  return <span className={`ax-chip ${tom}`}>{ic ? <Ic n={ic} s={12} /> : null}{t}</span>
}

function LinkHospital({ nome }: { nome: string }) {
  return (
    <div className="ax-hlink">
      <Ic n="predio" s={17} /><span><b>{nome}</b><small>endereço e com quem falar</small></span><Ic n="chevr" s={16} />
    </div>
  )
}

// ── Hoje ──────────────────────────────────────────────────────────────────────

/** A aba Hoje de uma médica: os números do dia, Fazer agora com Senhas aberta e os avisos recentes. */
export function ReplicaHoje({ marcas = {} }: Marcas<'topo' | 'resumo' | 'fazer' | 'abas'>) {
  return (
    <Celular altura={800}>
      <header className="ax-head hoje">
        <div className="ax-bar">
          <span className="ax-marca"><i>B+</i><span><b>BMais</b><small>Intelligence System</small></span></span>
          <span className="ax-sp" />
          <Botoes eu="RA" agenda={3} sino={4} marca={marcas.topo} />
        </div>
        <div className="ax-ola"><b>Olá, Renata</b><span>Segunda, 14 de dezembro · dia útil</span></div>
      </header>
      <div className="ax-cont">
        <div className="ax-resumo" data-aj-alvo={marcas.resumo}>
          <span className="crit"><b>4</b><small>senhas para lançar</small></span>
          <span className="warn"><b>2</b><small>contas no seu passo</small></span>
        </div>
        <div className="ax-sec frase">Fazer agora</div>
        <div className="ax-fz" data-aj-alvo={marcas.fazer}>
          <section className="ax-fz-s on">
            <div className="ax-fz-h">
              <span className="ax-fz-i crit"><Ic n="chave" s={16} /></span><b>Validação de senhas</b>
              <span className="ax-fz-n crit">4</span><span className="ax-seta up"><Ic n="chev" s={16} /></span>
            </div>
            <Linha tom="crit" titulo="Senha 1048213077 vencida" sub="São Lucas · venceu há 1 h 20 min" />
            <Linha tom="warn" titulo="Senha 1077120894 vence logo" sub="Vila Nova · faltam 2 h 40 min" />
          </section>
          <section className="ax-fz-s">
            <div className="ax-fz-h">
              <span className="ax-fz-i warn"><Ic n="doc" s={16} /></span><b>Contas</b>
              <span className="ax-fz-n warn">3</span><span className="ax-seta"><Ic n="chev" s={16} /></span>
            </div>
          </section>
          <section className="ax-fz-s">
            <div className="ax-fz-h">
              <span className="ax-fz-i crit"><Ic n="estetoscopio" s={16} /></span><b>Precisam de relatório</b>
              <span className="ax-fz-n crit">5</span><span className="ax-seta"><Ic n="chev" s={16} /></span>
            </div>
          </section>
        </div>
        <div className="ax-sec frase">Avisos recentes</div>
        <div className="ax-g">
          <Linha tom="warn" titulo="Lembrete do escritório" sub="Senha 1077120894 · Vila Nova" fim={<span className="ax-q hoje">há 1 h</span>} />
          <Linha tom="ok" titulo="Relatório aprovado" sub="Cláudia Prado · Santa Clara" fim={<span className="ax-q hoje">há 2 h</span>} />
          <Linha tom="info" titulo="Confirme o fechamento" sub="Vila Nova · 17/12, 09:00" fim={<span className="ax-q">ontem</span>} />
        </div>
      </div>
      <Abas ativa="hoje" n={{ senhas: 4, contas: 3, visitas: 5 }} marca={marcas.abas} />
    </Celular>
  )
}

// ── Visitas e Registrar relatório ─────────────────────────────────────────────

const PRECISAM: [string, string, ReactNode][] = [
  ['Marta Regina Souza', 'Santa Clara · UTI · 67 anos', <><Ic n="relogio" s={12} />há 9 dias</>],
  ['Jorge Antunes', 'São Lucas · Apto · 54 anos', 'nunca visitado'],
  ['Lúcia Ferraz', 'Santa Clara · Enf. · 71 anos', 'prorrogação termina hoje'],
  ['Pedro Henrique Sales', 'Bela Vista · Semi · 45 anos', <><Ic n="relogio" s={12} />há 12 dias</>],
  ['Ana Beatriz Lima', 'São Lucas · Apto · 38 anos', <><Ic n="relogio" s={12} />há 8 dias</>],
]
const VENCEM: [string, string, ReactNode][] = [
  ['Roberto Dias', 'Bela Vista · Apto · 62 anos', 'vence amanhã'],
  ['Cláudia Prado', 'Santa Clara · Enf. · 80 anos', 'vence em 2 dias'],
]

function LinhaPaciente({ tom, p: [nome, onde, quando], marca }: { tom: string; p: [string, string, ReactNode]; marca?: number }) {
  return (
    <div className="ax-l ax-vl" data-aj-alvo={marca}>
      <i className={`ax-p ${tom}`} />
      <span className="ax-vl-t">
        <span className="ax-vl-1"><b>{nome}</b></span>
        <span className="ax-vl-2"><small>{onde}</small><small className="ax-vl-q">{quando}</small></span>
      </span>
    </div>
  )
}

/** A aba Visitas em Visitar: os grupos de situação, abertos. */
export function ReplicaVisitas({ marcas = {} }: Marcas<'filtro' | 'busca' | 'paciente'>) {
  return (
    <Celular altura={800}>
      <TopoAba titulo="Visitas" eu="RA" agenda={3} sino={4} />
      <div className="ax-cont">
        <Seg opcoes={['Hoje · 3', 'Visitar · 7', 'Aprov. · 1', 'Todos · 24']} ativa={1} quatro marca={marcas.filtro} />
        <Busca texto="Buscar paciente, senha ou hospital" filtro marca={marcas.busca} />
        <div className="ax-grupos">
          <GrupoAbre tom="crit" titulo="Precisam de relatório" n={5}>
            {PRECISAM.map((p, j) => <LinhaPaciente key={p[0]} tom="crit" p={p} marca={j === 0 ? marcas.paciente : undefined} />)}
          </GrupoAbre>
          <GrupoAbre tom="cau" titulo="Vencem em breve" n={2}>
            {VENCEM.map((p) => <LinhaPaciente key={p[0]} tom="cau" p={p} />)}
          </GrupoAbre>
        </div>
      </div>
      <Abas ativa="visitas" n={{ senhas: 4, contas: 3, visitas: 5 }} />
    </Celular>
  )
}

/** A página do paciente, aberta pelo toque na linha. */
export function ReplicaPaciente({ marcas = {} }: Marcas<'ficha' | 'registrar'>) {
  return (
    <Celular altura={800}>
      <TopoPagina titulo="Paciente" sub="Santa Clara · CarePlus" />
      <div className="ax-cont">
        <div className="ax-card" data-aj-alvo={marcas.ficha}>
          <div className="ax-l1"><b>Marta Regina Souza</b><Chip t="Atrasado" tom="warn" ic="relogio" /></div>
          <dl className="ax-dl">
            <div><dt>Senha</dt><dd className="ax-mono">1046630215</dd></div>
            <div><dt>Atendimento</dt><dd className="ax-mono">4471209</dd></div>
            <div><dt>Internado desde</dt><dd>02/12/2026, 08:40</dd></div>
            <div><dt>Leito</dt><dd>UTI 07</dd></div>
            <div><dt>Especialidade</dt><dd>Clínica médica</dd></div>
            <div><dt>Sexo</dt><dd>feminino</dd></div>
          </dl>
        </div>
        <LinkHospital nome="Santa Clara" />
        <div className="ax-mini">
          <div><b>12</b><small>dias internado, gatilho 7</small></div>
          <div><b>UTI</b><small>tipo de leito</small></div>
          <div><b>05/12</b><small>última visita aprovada</small></div>
          <div><b>08/12</b><small>próximo vencimento, a cada 3 dias</small></div>
        </div>
        <div className="ax-sec">Relatórios</div>
        <div className="ax-card">
          <div className="ax-l1"><b style={{ fontSize: 15.5 }}>05/12/2026</b><Chip t="Aprovado" tom="ok" ic="ok" /></div>
          <div className="ax-l2"><span>Renata Alves</span><span>·</span><span>pelo auditor</span></div>
        </div>
      </div>
      <div className="ax-pgf">
        <span className="ax-fb pri" data-aj-alvo={marcas.registrar}><Ic n="lapis" s={18} />Registrar relatório</span>
      </div>
    </Celular>
  )
}

/** Registrar relatório no passo 2 de 6 (Quadro clínico), já preenchido. */
export function ReplicaRelatorio({ marcas = {} }: Marcas<'trilha' | 'texto' | 'continuar'>) {
  return (
    <Celular altura={800}>
      <TopoPagina titulo="Registrar relatório" sub="Marta Regina Souza · Santa Clara" />
      <div className="ax-cont">
        <div className="ax-rw-topo" data-aj-alvo={marcas.trilha}>
          <div className="ax-trilha">
            {[0, 1, 2, 3, 4, 5].map((j) => <span key={j} className={`ax-traco${j === 0 ? ' feito' : j === 1 ? ' agora' : ''}`} />)}
          </div>
          <div className="ax-rw-info"><span>Passo 2 de 6 · obrigatório</span><span>Depois: Quadro de internação</span></div>
        </div>
        <div className="ax-rw-tit">Quadro clínico</div>
        <p className="ax-rw-sub">O que você viu no paciente.</p>
        <div className="ax-campo" data-aj-alvo={marcas.texto}>
          <div className="ax-campo-h"><b>Relatório da visita</b><em className="ax-tag obr">obrigatório</em></div>
          <p className="ax-ajuda">Evolução, conduta e se mantém critério de internação.</p>
          <div className="ax-in texto foco">
            Sem febre há 48 h, hemodinamicamente estável. Segue com antibiótico venoso, com troca para via oral prevista
            para amanhã. Mantém critério de internação em UTI para monitorização.
          </div>
        </div>
        <div className="ax-campo">
          <div className="ax-campo-h"><b>Diagnóstico principal (CID)</b><em className="ax-tag">opcional</em></div>
          <p className="ax-ajuda">Vai como sugestão: a coordenação técnica confirma na aprovação.</p>
          <div className="ax-pego">
            <b className="ax-cod ax-mono">J18.9</b><span>Pneumonia não especificada</span>
            <span className="ax-tira"><Ic n="x" s={15} /></span>
          </div>
        </div>
      </div>
      <div className="ax-pgf">
        <div className="ax-rw-nav" data-aj-alvo={marcas.continuar}>
          <span className="ax-fb sec"><Ic n="chevl" s={18} />Voltar</span>
          <span className="ax-fb pri">Continuar<Ic n="chevr" s={18} /></span>
        </div>
      </div>
    </Celular>
  )
}

// ── Senhas ────────────────────────────────────────────────────────────────────

const VALIDEI = (marca?: number) => <span className="ax-b ok" data-aj-alvo={marca}>Validei</span>

/** A aba Senhas em Para lançar: os grupos pelo prazo, o Validei em cada linha e o botão Lançar senha. */
export function ReplicaSenhas({ marcas = {} }: Marcas<'abas' | 'validei' | 'linha' | 'lancar'>) {
  return (
    <Celular altura={800}>
      <TopoAba titulo="Validação de senhas" eu="RA" agenda={3} sino={4} />
      <div className="ax-cont">
        <Seg opcoes={['Para lançar · 4', 'Lançadas hoje · 2']} ativa={0} marca={marcas.abas} />
        <Busca texto="Buscar senha, paciente ou hospital" filtro />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--ax-mu)' }}>Pelo prazo, a primeira vence antes</span>
          <span className="ax-fb sec sm">Selecionar</span>
        </div>
        <div className="ax-grupos">
          <GrupoAbre tom="crit" titulo="Passou do prazo da B+" n={1}>
            <Linha tom="crit" titulo={<><span className="ax-mono">1048213077</span> · São Lucas</>}
              sub="Jorge Antunes · a operadora aceita até 15/12, 09:00" fim={VALIDEI()} />
          </GrupoAbre>
          <GrupoAbre tom="warn" titulo="Vence em até 4 horas" n={1}>
            <Linha tom="warn" titulo={<><span className="ax-mono">1077120894</span> · Vila Nova</>}
              sub="Helena Moura · faltam 2 h 40 min" fim={VALIDEI(marcas.validei)} />
          </GrupoAbre>
          <GrupoAbre tom="info" titulo="No prazo" n={2}>
            <Linha tom="info" titulo={<><span className="ax-mono">1030551287</span> · Bela Vista</>}
              sub="Pedro Henrique Sales · faltam 18 h 30 min" fim={VALIDEI()} marca={marcas.linha} />
            <Linha tom="info" titulo={<><span className="ax-mono">1048219902</span> · Santa Clara</>}
              sub="Lúcia Ferraz · faltam 21 h 10 min" fim={VALIDEI()} />
          </GrupoAbre>
        </div>
      </div>
      <span className="ax-fab" data-aj-alvo={marcas.lancar}><Ic n="mais" s={18} />Lançar senha</span>
      <Abas ativa="senhas" n={{ senhas: 4, contas: 3, visitas: 5 }} />
    </Celular>
  )
}

/** A página da senha que vence logo, ainda sem lançamento. */
export function ReplicaSenha({ marcas = {} }: Marcas<'prazos' | 'lancar'>) {
  return (
    <Celular altura={800}>
      <TopoPagina titulo="Senha" sub="Vila Nova · SulAmérica" />
      <div className="ax-cont">
        <div className="ax-card" data-aj-alvo={marcas.prazos}>
          <div className="ax-l1"><b className="ax-mono" style={{ fontSize: 19 }}>1077120894</b><Chip t="no portal" tom="warn" ic="relogio" /></div>
          <dl className="ax-dl">
            <div><dt>Paciente</dt><dd>Helena Moura</dd></div>
            <div><dt>Operadora</dt><dd>SulAmérica</dd></div>
            <div><dt>Solicitada</dt><dd>13/12/2026, 13:00</dd></div>
            <div><dt>Prazo da B+</dt><dd>14/12/2026, 13:00</dd></div>
            <div><dt>Prazo da operadora</dt><dd>15/12/2026, 13:00</dd></div>
          </dl>
        </div>
        <div className="ax-hlink">
          <Ic n="estetoscopio" s={17} /><span><b>Helena Moura</b><small>ver ficha do paciente</small></span><Ic n="chevr" s={16} />
        </div>
        <LinkHospital nome="Vila Nova" />
        <div className="ax-sec">O que aconteceu</div>
        <div className="ax-card">
          <div className="ax-ev"><span><Ic n="relogio" s={16} /></span><div><b>Solicitada no portal</b><small>13/12/2026, 13:00</small></div></div>
          <div className="ax-ev"><span><Ic n="relogio" s={16} /></span><div><b>Lembrete do escritório</b><small>14/12/2026, 09:15</small></div></div>
        </div>
      </div>
      <div className="ax-pgf">
        <div className="ax-bts" data-aj-alvo={marcas.lancar}>
          <span className="ax-fb ok"><Ic n="ok" s={18} />Validei</span>
          <span className="ax-fb sec">Cancelei</span>
        </div>
      </div>
    </Celular>
  )
}

// ── Contas ────────────────────────────────────────────────────────────────────

type MarcaContas = 'dia' | 'fechamento' | 'passo' | 'pelaSenha'

/** A aba Contas em Hoje, vista pelo enfermeiro: o fechamento do dia e as contas, cada uma com o passo que espera. */
function TelaContas({ marcas = {} }: Marcas<MarcaContas>) {
  return (
    <>
      <TopoAba titulo="Contas" eu="CN" agenda={0} sino={2} />
      <div className="ax-cont">
        <Seg opcoes={['Hoje', 'Semana']} ativa={0} marca={marcas.dia} />
        <Busca texto="Buscar hospital, senha ou paciente" />
        <div className="ax-g">
          <div className="ax-gh" data-aj-alvo={marcas.fechamento}>
            <b>Santa Clara · 09:00 · CarePlus<Ic n="chevr" s={14} /></b>
            <small>Você é o enfermeiro · com Renata Alves · 1 de 4 fechadas</small>
          </div>
          <Linha tom="warn" titulo={<><span className="ax-mono">1052230418</span> · Marta Regina Souza</>}
            sub="P · capeante a abrir · alta 12/12" fim={<span className="ax-b" data-aj-alvo={marcas.passo}>Capeante</span>} />
          <Linha tom="warn" titulo={<><span className="ax-mono">1052230977</span> · Osvaldo Ramos</>}
            sub="PP1 · a triar · internado" fim={<span className="ax-b">Triar</span>} />
          <Linha titulo={<><span className="ax-mono">1052229140</span> · Lúcia Ferraz</>} sub="P · na auditoria médica · alta 11/12" />
          <Linha tom="ok" titulo={<><span className="ax-mono">1052228805</span> · Jorge Antunes</>} sub="DG · finalizada · alta 10/12" />
          <div className="ax-mais" data-aj-alvo={marcas.pelaSenha}><Ic n="mais" s={15} />Cadastrar conta</div>
          <div className="ax-mais">Lançar lote de pronto socorro ou ambulatório</div>
        </div>
      </div>
      <Abas ativa="contas" n={{ contas: 2 }} />
    </>
  )
}

export function ReplicaContas({ marcas = {} }: Marcas<MarcaContas>) {
  return <Celular altura={800}><TelaContas marcas={marcas} /></Celular>
}

/** A folha Abrir o capeante, por cima da aba Contas, preenchida. */
export function ReplicaCapeante({ marcas = {} }: Marcas<'campos' | 'enviar'>) {
  return (
    <Celular altura={860}>
      <TelaContas />
      <div className="ax-veu" />
      <div className="ax-folha">
        <div className="ax-alca" />
        <div className="ax-folha-t">Abrir o capeante</div>
        <p><span className="ax-mono">1052230418</span> · Marta Regina Souza</p>
        <div className="ax-cx"><b>P · Internação, conta única</b><p>Alta em 12/12: conta única da internação.</p></div>
        <div className="ax-form" data-aj-alvo={marcas.campos}>
          <div className="ax-rot">Acomodação<span className="ax-in">UTI<Ic n="chev" s={16} /></span></div>
          <div className="ax-rot">Valor apresentado (R$)<span className="ax-in ax-mono">48.730,00</span></div>
          <div className="ax-rot">Glosa de enfermagem (R$)<span className="ax-in ax-mono">1.250,00</span></div>
          <div className="ax-bts">
            <div className="ax-rot">Diárias cobradas<span className="ax-in">10</span></div>
            <div className="ax-rot">Glosadas<span className="ax-in">1</span></div>
          </div>
          <div className="ax-rot">Justificativa da glosa
            <span className="ax-in texto">Diária de UTI cobrada no dia da transferência para o quarto.</span>
          </div>
        </div>
        <span className="ax-fb pri" data-aj-alvo={marcas.enviar}><Ic n="enviar" s={18} />Enviar ao médico</span>
      </div>
    </Celular>
  )
}

// ── Minha agenda e fechamento ─────────────────────────────────────────────────

/** Os 28 dias do calendário de Minha agenda, de hoje (segunda, 14/12) em diante: [dia, classes]. */
const DIAS: [number, string][] = [
  [14, 'hoje agv'], [15, 'vis'], [16, ''], [17, 'tem'], [18, 'vis'], [19, 'fds'], [20, 'fds'],
  [21, 'vis'], [22, ''], [23, 'tem'], [24, ''], [25, 'fds'], [26, 'fds'], [27, 'fds'],
]

/** A folha do dia (quinta, 17/12), por cima de Minha agenda: o fechamento, agendar visita e a disponibilidade. */
export function ReplicaDia({ marcas = {} }: Marcas<'dia' | 'fechamento' | 'ausencia'>) {
  return (
    <Celular altura={860}>
      <TopoPagina titulo="Minha agenda" sub="Visitas, fechamentos, compromissos e disponibilidade" />
      <div className="ax-cont">
        <div className="ax-sec">Visitas hoje · 1</div>
        <div className="ax-chips"><Chip t="Santa Clara · 14:00" tom="ok" ic="cal" /></div>
        <div className="ax-sec">Calendário</div>
        <div className="ax-cal">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x, j) => <span key={j} className="ax-cal-h">{x}</span>)}
          <span />
          {DIAS.map(([d, c]) => <span key={d} className={`ax-dia ${c}`}>{d}</span>)}
        </div>
      </div>
      <div className="ax-veu" />
      <div className="ax-folha">
        <div className="ax-alca" />
        <div className="ax-ag-cab" data-aj-alvo={marcas.dia}>
          <div className="ax-folha-t">Quinta, 17/12</div>
          <small>1 hospital na sua agenda de serviços</small>
        </div>
        <span className="ax-lab">Fechamentos de contas · 1</span>
        <div className="ax-ag-lista" data-aj-alvo={marcas.fechamento}>
          <div className="ax-ag-item">
            <span className="ax-ag-i"><Ic n="doc" s={16} /></span>
            <span className="ax-ag-t"><b>Vila Nova</b><small>SulAmérica · você é o médico · confirme a data</small></span>
            <span className="ax-ag-hora"><Ic n="relogio" s={13} />09:00</span>
            <Ic n="chevr" s={16} />
          </div>
        </div>
        <span className="ax-lab">Compromissos</span>
        <p className="ax-vazio">Nenhum compromisso da B+ para você neste dia.</p>
        <span className="ax-lab">Visitas agendadas</span>
        <p className="ax-vazio">Nenhuma visita agendada por você neste dia.</p>
        <span className="ax-lab">Agendar visita em</span>
        <div className="ax-esc">
          <span className="ax-esc-i"><Ic n="predio" s={16} /></span><span>Escolha o hospital</span><Ic n="chev" s={18} />
        </div>
        <span className="ax-fb pri"><Ic n="cal" s={18} />Agendar visita</span>
        <span className="ax-lab">Disponibilidade</span>
        <span className="ax-fb sec" data-aj-alvo={marcas.ausencia}><Ic n="pausa" s={18} />Não estarei disponível</span>
      </div>
    </Celular>
  )
}

/** A página do fechamento de quinta, ainda sem confirmação: Confirmar ou Pedir troca. */
export function ReplicaFechamento({ marcas = {} }: Marcas<'confirmar' | 'troca'>) {
  return (
    <Celular altura={800}>
      <TopoPagina titulo="Fechamento" sub="Quinta, 17/12, 09:00" />
      <div className="ax-cont">
        <div className="ax-card">
          <div className="ax-l1"><b>Vila Nova</b><Chip t="confirme a data" tom="warn" ic="relogio" /></div>
          <dl className="ax-dl">
            <div><dt>Data</dt><dd>17/12/2026, 09:00</dd></div>
            <div><dt>Operadora</dt><dd>SulAmérica</dd></div>
            <div><dt>Você vai como</dt><dd>médico</dd></div>
            <div><dt>Com</dt><dd>Carlos Nunes</dd></div>
            <div><dt>Cidade</dt><dd>Belo Horizonte, MG</dd></div>
            <div><dt>Contas</dt><dd>chegam no dia</dd></div>
          </dl>
        </div>
        <LinkHospital nome="Vila Nova" />
      </div>
      <div className="ax-pgf">
        <div className="ax-bts">
          <span className="ax-fb ok" data-aj-alvo={marcas.confirmar}><Ic n="ok" s={18} />Confirmar</span>
          <span className="ax-fb sec" data-aj-alvo={marcas.troca}>Pedir troca</span>
        </div>
      </div>
    </Celular>
  )
}
