export default function Livros(){
 return <svg className="cx-art" viewBox="0 0 300 248" aria-hidden="true">
 <defs>
 {Object.entries({azul:["#36e9ff","#008afa","#0033c1"],rosa:["#ff8fc7","#ff1981","#ab005b"],cap:["#658eff","#2547dd","#071893"],ouro:["#fff88a","#ffcf00","#f39800"],papel:["#cbd1ef","#fff","#e9eaff"]}).map(([id,cs])=><linearGradient key={id} id={"cx-"+id} x2="1" y2=".45">{cs.map((c,i)=><stop key={i} offset={i/2} stopColor={c}/>)}</linearGradient>)}
 </defs>
 <g fill="none" stroke="#ffda13" strokeWidth="5" strokeLinecap="round"><path d="M24 53l-16 -1 M31 35L15 20 M47 24L42 8"/></g>
 {["rosa","azul"].map((cor,i)=><g key={cor} transform={i?"translate(0 64)":"translate(18 122)"}>
 <path fill={"url(#cx-"+cor+")"} d="M13 49L98 9Q105 6 114 8L198 20Q215 22 215 39V62Q215 74 204 79L122 119Q118 121 108 120L10 104Q3 102 8 97L15 93V57Q1 55 13 49"/>
 <path fill="url(#cx-papel)" d="M15 57L106 70Q121 72 119 98Q119 114 106 112L15 98Z"/>
 <path fill="none" stroke="#aeb8e03b" strokeWidth="2" d="M15 85l88 14M15 90l82 13"/>
 <path fill="none" stroke="white" opacity=".4" strokeWidth="3" d="M12 53L109 67Q117 68 122 66L202 26"/>
 </g>)}
 <path d="M71 54L76 91Q111 120 174 94L180 54Z" fill="url(#cx-cap)"/>
 <path d="M29 42L123 17Q131 15 141 18L231 42Q237 47 231 53L137 79Q130 81 122 79L30 52Q24 48 29 42" fill="url(#cx-cap)"/>
 <path d="M129 45L203 55Q213 57 213 67V89" stroke="#ffcc00" strokeWidth="5" fill="none"/><ellipse cx="129" cy="45" rx="10" ry="5" fill="#7992ff"/>
 <path d="M210 81h7l5 21q-8 5-17 0z" fill="url(#cx-ouro)"/>
 <ellipse cx="251" cy="155" rx="36" ry="10" fill="#ea8200"/>
 {["#ff4369","#a5e9ff","#fc9b26","#ff4287"].map((c,i)=><g key={c} transform={`rotate(${i*16-22} 250 170)`}><rect x="246" y={106+i%2*14} width="10" height="69" rx="3" fill={c}/><path d={`M246 ${106+i%2*14}l5 -12 5 12Z`} fill="#ffe1b3"/></g>)}
 <path d="M215 154Q251 171 287 154L278 218Q253 236 225 218Z" fill="url(#cx-ouro)"/>
 </svg>
}
