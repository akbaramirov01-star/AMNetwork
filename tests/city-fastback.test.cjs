const test = require('node:test');
const assert = require('node:assert/strict');
test('Grand panels remain symmetric, keep rocker height and cannot fold over',async()=>{
  const {rise}=await import('../city/src/fastback.js');
  for(let i=0;i<=10;i++) for(let j=-25;j<=25;j++) {
    const x=i/10,z=j/10;
    for(let k=0;k<=75;k++){
      const y=k/50,d=rise(x,y,z);
      assert.equal(d,rise(-x,y,z));
      if(y<=.52)assert.equal(Math.abs(d),0);
      assert.ok(.02+rise(x,y+.02,z)-d>.006);
    }
  }
  assert.ok(rise(0,1.38,-1.2)<-.1);
  assert.ok(rise(0,.87,2.45)<-.11);
  assert.ok(rise(0,1.04,-2.36)>.08);
  for(const [x,y,z] of [[.868,.6,.9],[.868,.6,-.15],[.385,1.135,.05],[.385,.842,.585],[0,.985,1.03],[.815,.358,-1.33],[.815,.358,1.612]])assert.equal(Math.abs(rise(x,y,z)),0);
});
