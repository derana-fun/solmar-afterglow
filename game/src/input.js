// Track keyboard state and consume one-shot gameplay actions.
export function createInput() {
  const down=new Set(),pressed=new Set();
  const codes=new Set([
    'KeyW','KeyA','KeyS','KeyD','KeyF','KeyM','KeyR','KeyP','KeyE','KeyQ','KeyG',
    'Digit1','Digit2','Digit3','KeyJ','KeyK','KeyL','Escape','Enter','Space',
    'ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'
  ]);
  addEventListener('keydown',event=>{
    if(!codes.has(event.code))return;
    if(event.target instanceof HTMLButtonElement&&(event.code==='Space'||event.code==='Enter'))return;
    event.preventDefault();down.add(event.code);if(!event.repeat)pressed.add(event.code);
  });
  addEventListener('keyup',event=>down.delete(event.code));
  addEventListener('blur',()=>{down.clear();pressed.clear();});
  return {
    held(code){return down.has(code);},
    take(code){const value=pressed.has(code);pressed.delete(code);return value;},
    axis(negative,positive,negativeAlt,positiveAlt){
      return Number(down.has(positive)||down.has(positiveAlt))-Number(down.has(negative)||down.has(negativeAlt));
    },
    clear(){down.clear();pressed.clear();}
  };
}
