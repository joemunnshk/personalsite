// Evaluate in the Blockworks browser tab with Volume Overview set to Cumulative / Daily / All.
// Read the same dated Total tooltips shown when hovering the chart.
(async()=>{
const chart=document.querySelector('[title="Collector Crypt: Volume Overview"]').parentElement.parentElement.parentElement.parentElement.parentElement;
if (!chart.innerText.includes('Buybacks/Repurchase') || !chart.innerText.includes('Daily') ||
    !chart.innerText.includes('All')) throw Error('Check the chart and daily selection');
const canvas=[...chart.querySelectorAll('canvas')].at(-1);
const rect=canvas.getBoundingClientRect();
const rows={};
for(let x=Math.floor(rect.right)-1;x>rect.right-36;x--){
 const y=Math.round(rect.top+rect.height/2);
 const target=document.elementFromPoint(x,y);
 for(const type of ['pointermove','mousemove'])target.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:y,bubbles:true,pointerType:'mouse'}));
 await new Promise(resolve=>setTimeout(resolve,95));
 const m=document.body.innerText.match(/(\d{1,2} [A-Z]{3} 20\d\d)\nVolume [^]*?\nTotal\n\$([\d,]+)\s*$/);
 if(m)rows[m[1]]=Number(m[2].replaceAll(',',''));
 if(Object.keys(rows).length===10)break;
}
return rows;
})()
