'use strict';
// Frozen eval2_full_annotation_v1, all24_common. Each pair is [mean, applicable clips].
const narrationResults = [
 {"key":"gemini31","method":"Gemini 3.1 Flash Lite","scored":3154,"attempted":3311,"errors":157,"scores":[[2.2776,2500],[3.0754,1962],[2.0342,322],[2.2092,306],[1.2709,683],[2.1102,236],[1.2034,59],[3.4296,2530],[2.4696,2530]]},
 {"key":"qwenomni30b","method":"Qwen3-Omni 30B-A3B","scored":3113,"attempted":3254,"errors":141,"scores":[[1.9096,2500],[2.6774,1962],[1.705,322],[1.7059,306],[1.7086,683],[1.8983,236],[1.1356,59],[3.0241,2530],[2.1372,2530]]},
 {"key":"minicpm","method":"MiniCPM-o 4.5 Duplex","scored":3148,"attempted":3311,"errors":163,"scores":[[1.8312,2500],[2.5953,1962],[1.6335,322],[2.1307,306],[1.5329,683],[1.6568,236],[1.0678,59],[2.6711,2530],[1.9245,2530]]},
 {"key":"ours_sft1720","method":"InterAD / SFT 1720","scored":3187,"attempted":3285,"errors":98,"scores":[[1.682,2500],[2.2655,1962],[1.3665,322],[1.5686,306],[1.4334,683],[1.6356,236],[1.2712,59],[2.968,2530],[1.9885,2530]]},
 {"key":"ours_grpo933","method":"InterAD / GRPO 933","scored":3203,"attempted":3297,"errors":94,"scores":[[2.028,2500],[2.7859,1962],[1.5714,322],[1.7745,306],[1.3792,683],[1.7458,236],[1.2712,59],[3.2984,2530],[2.3178,2530]]},
 {"key":"shot_anyface03","method":"Shot-by-Shot + AnyFace 0.3","scored":3063,"attempted":3311,"errors":248,"scores":[[1.6656,2500],[2.3445,1962],[1.4441,322],[1.5196,306],[1.2064,683],[1.1907,236],[1.1525,59],[2.8071,2530],[1.8881,2530]]},
 {"key":"minicpm_duplex_charmem","method":"MiniCPM-o 4.5 Duplex + character memory","scored":3205,"attempted":3311,"errors":106,"scores":[[1.6144,2500],[2.0989,1962],[1.4255,322],[1.6569,306],[1.3309,683],[1.2373,236],[1.0508,59],[2.2372,2530],[1.6593,2530]]}
];
const narrationDimensions = [
 ['Cast','Characters and actions','Who acts, how they react and how they relate to one another.'],
 ['Scene','Setting','Where and when the scene takes place and how the space is arranged.'],
 ['Genre','Genre conventions','Recognizable conventions of the film’s genre.'],
 ['Shot','Camera and framing','Relevant camera movement, framing and composition.'],
 ['Sound','Sound cues','Sound events supported by the annotated reference.'],
 ['Text','On-screen text','Visible words such as signs and subtitles.'],
 ['Culture','Cultural references','Cultural and intertextual references supported by the scene.'],
 ['Style','Language and style','Clear, concise language suited to audio description.'],
 ['Flow','Within-clip coherence','Consistent references and a clear sequence of events within the clip.']
];

function leaderboardCSV(interactions){
 const rows=[['Track','Method ID','Method','Setting','Subset','Metric','Mean','Valid n','Pool size','Declared','Attempted','Scored clips before intersection','Judge errors','Flagged']];
 for(const row of interactions){
  row.values.forEach(([total,c,cn,g,gn,errors,flagged],i)=>{
   const common=['Interaction',row.key,row.method,row.input,['L1','L2','L3','Overall'][i]];
   for(const [metric,mean,n] of [['Correctness',c,cn],['Grounding',g,gn]]){
    rows.push([...common,metric,mean,n,total,total,total,'',errors,flagged]);
   }
  });
 }
 for(const row of narrationResults){
  row.scores.forEach(([mean,n],i)=>{
   rows.push(['Narration',row.key,row.method,'eval2_full_annotation_v1','all24_common',
    'D'+(i+1)+' '+narrationDimensions[i][1],mean,n,2530,3311,row.attempted,row.scored,row.errors,'']);
  });
 }
 return rows.map(row=>row.map(v=>typeof v==='string'?'"'+v.replaceAll('"','""')+'"':v).join(',')).join('\n')+'\n';
}
