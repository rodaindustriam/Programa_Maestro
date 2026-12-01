// Doble de Sheets v4: lotes atómicos, inserción de filas y metadata que acompaña la fila.
module.exports=function sheetsFake(ctx,book){
 const metadata=[],sheet=book.getSheetByName('Productos');let before=false,after=false,batches=0,lastBatch=null,omitZero=false,stringIndices=false;
 book.getId=()=> '1qzuGTk_Jvof6OTY2_WPiBjdpITWfeCibv0HNihKGCTA';sheet.getSheetId=()=>sheet.testSheetId==null?101:sheet.testSheetId;sheet.getMaxRows=()=>sheet.gridRows||100;
 const range=sheet.getRange.bind(sheet),letter=c=>{let r='';for(;c;c=Math.floor((c-1)/26))r=String.fromCharCode(65+(c-1)%26)+r;return r;};
 sheet.getRange=function(r,c,n=1,w=1){const out=range(r,c,n,w);out.getFormulas=()=>out.getFormulasR1C1().map((f,i)=>f.map((v,j)=>v.replace(/RC\[(-?\d+)\]/g,(_m,d)=>letter(c+j+Number(d))+(r+i))));return out;};
 function insert(at){
  sheet.rows.splice(at,0,[]);const formulas=new Map();for(const [key,value]of sheet.formulas){const [r,c]=key.split(':').map(Number);formulas.set((r>at?r+1:r)+':'+c,value);}sheet.formulas=formulas;
  for(const m of metadata){const d=m.location.dimensionRange;if(d.startIndex>=at){d.startIndex++;d.endIndex++;}}
 }
 function value(r,c,cell){sheet.rows[r-1]??=[];sheet.formulas.delete(r+':'+c);const v=cell.userEnteredValue;
  if(!v){sheet.rows[r-1][c-1]='';return;}
  if('formulaValue'in v){sheet.formulas.set(r+':'+c,v.formulaValue);sheet.rows[r-1][c-1]='';return;}
  sheet.rows[r-1][c-1]='numberValue'in v?v.numberValue:'boolValue'in v?v.boolValue:v.stringValue;
 }
 ctx.Sheets={Spreadsheets:{
 DeveloperMetadata:{search(body){const key=body.dataFilters[0].developerMetadataLookup;return {matchedDeveloperMetadata:metadata.filter(m=>m.metadataKey===key.metadataKey&&m.metadataValue===key.metadataValue).map(m=>({developerMetadata:(()=>{const copia=structuredClone(m),d=copia.location.dimensionRange;if(omitZero && d.sheetId===0)delete d.sheetId;if(stringIndices){d.startIndex=String(d.startIndex);d.endIndex=String(d.endIndex);}return copia;})()}))};}},
 Values:{get(_book,a1){const row=Number(a1.match(/!A(\d+)/)[1]),end=a1.match(/:([BP])(\d+)?/),fin=end[2]?Number(end[2]):sheet.getLastRow(),cols=end[1]==='P'?16:2;return {values:Array.from({length:Math.max(0,fin-row+1)},(_,r)=>Array.from({length:cols},(_,i)=>{const v=sheet.value(row+r,i+1);return v instanceof Date?v.getTime()/86400000+25569:v;}))};},batchGetByDataFilter(body){const id=body.dataFilters[0].developerMetadataLookup.metadataId,m=metadata.find(m=>m.metadataId===id);if(!m)return {valueRanges:[]};const d=m.location.dimensionRange;return {valueRanges:[{valueRange:{range:"'Productos'!A"+(d.startIndex+1)+':P'+d.endIndex}}]};}},
 batchUpdate(body){
  batches++;lastBatch=structuredClone(body);if(before){before=false;throw Error('API_BEFORE_COMMIT');}
  const snapshot={rows:structuredClone(sheet.rows),formulas:new Map(sheet.formulas),metadata:structuredClone(metadata)};
  try{for(const request of body.requests){
   if(request.insertDimension){insert(request.insertDimension.range.startIndex);continue;}
   if(request.appendDimension){sheet.rows.push([]);sheet.gridRows=(sheet.gridRows||100)+1;continue;}
   if(request.copyPaste){const p=request.copyPaste;if(p.pasteType!=='PASTE_FORMULA')continue;
    for(let c=p.source.startColumnIndex;c<p.source.endColumnIndex;c++){
     const f=sheet.formulas.get((p.source.startRowIndex+1)+':'+(c+1));if(!f)continue;
     const delta=p.destination.startRowIndex-p.source.startRowIndex;
     const adjusted=f.replace(/(\$?[A-Z]+)(\$?)(\d+)/g,(m,col,abs,row)=>abs?m:col+(Number(row)+delta));
     value(p.destination.startRowIndex+1,c+1,{userEnteredValue:{formulaValue:adjusted}});
    }continue;
   }
   if(request.updateCells){const u=request.updateCells;for(let r=0;r<u.rows.length;r++)for(let c=0;c<u.rows[r].values.length;c++)value(u.range.startRowIndex+r+1,u.range.startColumnIndex+c+1,u.rows[r].values[c]);continue;}
   if(request.createDeveloperMetadata){if(metadata.some(m=>m.metadataId===request.createDeveloperMetadata.developerMetadata.metadataId))throw Error('METADATA_ID_ALREADY_EXISTS');metadata.push(structuredClone(request.createDeveloperMetadata.developerMetadata));continue;}
   throw Error('Unsupported Sheets request');
  }}catch(error){sheet.rows=snapshot.rows;sheet.formulas=snapshot.formulas;metadata.splice(0,metadata.length,...snapshot.metadata);throw error;}
  if(after){after=false;throw Error('API_LOST_REPLY_AFTER_COMMIT');}return {replies:[]};
 }
 }};
 return {metadata,omitZero(v=true){omitZero=v;},stringIndices(v=true){stringIndices=v;},replay(){return ctx.Sheets.Spreadsheets.batchUpdate(structuredClone(lastBatch));},get batches(){return batches;},failBefore(){before=true;},loseReply(){after=true;}};
};
