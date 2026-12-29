const rooftop = { width: 320, height: 128, horizon: 93 };

export function drawRooftop(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height, horizon } = rooftop;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const roofColors = ['#203044', '#28394e', '#3d5265'];
  let seed = 30;
  const pick = max => {
    seed = (seed * 73 + 41) % 65521;
    return seed % max;
  };

  rect(0, 0, width, height, '#292043');
  rect(0, 30, width, 22, '#4b3155');
  rect(0, 52, width, 41, '#9b5366');
  for (let i = 0; i < 48; i += 1) {
    rect(pick(width), 3 + pick(56), 1, 1, ['#404a6d', '#52617e', '#6c7182'][i % 3]);
  }
  const moonRows = [[257, 16, 13], [254, 18, 19], [252, 21, 23], [251, 25, 25], [252, 30, 23], [254, 34, 19], [257, 37, 13]];
  for (const [x, y, w] of moonRows) rect(x, y, w, 4, '#ffc77a');
  rect(249, 25, 27, 2, '#ef9570');
  rect(260, 33, 17, 2, '#dfa07a');
  for (const [x, y, w] of [[18, 30, 54], [64, 45, 68], [177, 38, 72], [273, 47, 40]]) {
    rect(x, y, w, 2, '#35445d');
    rect(x + 8, y + 2, w - 17, 1, '#35445d');
  }

  function skyline(yBase, body, side, lights, minHeight) {
    for (let x = -3; x < width;) {
      const w = 8 + pick(17);
      const h = minHeight + pick(28);
      const y = yBase - h;
      rect(x, y, w, h, body);
      rect(x + w - 3, y + 2, 3, h - 2, side);
      rect(x + 2, y - 2, w - 5, 2, side);
      if (w > 15) {
        rect(x + 4, y - 6, 2, 5, body);
        rect(x + 4, y - 7, 2, 1, lights[0]);
      }
      for (let wy = y + 5; wy < yBase - 3; wy += 5) {
        for (let wx = x + 3; wx < x + w - 3; wx += 4) {
          if (pick(4) !== 0) rect(wx, wy, 2, 1, lights[pick(lights.length)]);
        }
      }
      x += w + 1 + pick(5);
    }
  }
  skyline(92, '#50395e', '#493553', ['#566c85', '#637892', '#695b74'], 18);
  skyline(95, '#252640', '#34314e', ['#315469', '#496675', '#866458'], 12);

  rect(0, 86, 320, 7, '#101b2d');
  rect(0, 87, 320, 2, '#32475c');
  rect(0, horizon, 320, 35, '#342938');
  rect(0, horizon, 320, 2, '#79606a');
  rect(0, 110, 320, 1, '#36485d');
  rect(0, 121, 320, 7, '#142337');
  for (let i = 0; i < 30; i += 1) {
    rect(pick(width), 95 + pick(24), 2 + pick(18), 1, roofColors[i % roofColors.length]);
  }
  for (const x of [10, 294]) {
    rect(x, 80, 16, 12, '#1b2c41');
    rect(x - 1, 79, 18, 2, '#596979');
    rect(x + 3, 83, 10, 1, '#475d70');
    rect(x + 3, 86, 10, 1, '#475d70');
  }
  for (const x of [61, 242]) rect(x - 3, horizon + 2, 24, 2, '#101a29');

}

const standIn = [
  '......oooo......','.....oggggo.....','.....oggllo.....','.....oggggo.....',
  '......occo......','...oooccccoo....','..ogggccccggo...', '..ogogccggogo...',
  '..oc.ogggg.co...', '..oo.ogggg.oo...', '.....ogccgo.....','....oggooggo....',
  '...oggo..oggo...', '...ogo....ogo...', '..ogco....ocgo..', '..oooo....oooo..'
];
const standInColors={o:'#231b2a',g:'#785c79',c:'#9b7480',l:'#ffd591'};

export function createStandIn() {
  const canvas=document.createElement('canvas');
  canvas.width=16;canvas.height=16;
  const ctx=canvas.getContext('2d');
  for(const [y,row] of standIn.entries())for(const [x,pixel] of [...row].entries()){
    if(!standInColors[pixel])continue;
    ctx.fillStyle=standInColors[pixel];ctx.fillRect(x,y,1,1);
  }
  return canvas;
}
