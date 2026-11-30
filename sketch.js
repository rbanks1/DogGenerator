// DOG GENERATOR. Copyright 2020. Richard Banks
// Automatically generates a randomly shaped and coloured dog

//#region GLOBAL VARIABLES
let rectOver = false;
// The area a dog can occupy in its own drawing coordinates (head and ears can
// reach above y=0, higher still mid-twitch; the shadow reaches below y=400;
// a stretch can push the nose a little past x=720)
let dogBounds = { x: -10, y: -115, w: 750, h: 555 };
// The dogs currently on screen. Each has a random seed, so it can be redrawn
// every frame with exactly the same shape, plus the state of its tail wag,
// ear twitch, stretch, eyebrow twitch and breathing.
let dogs = [];
let wagChance = 1 / 600; // Chance per frame a still dog starts wagging (~every 10s at 60fps)
let wagDuration = 1200; // How long a wag lasts, in milliseconds
let wagSpeed = 4; // Wags per second
let wagAngle = 0.5; // How far the tail swings either way, in radians
let earChance = 1 / 900; // Chance per frame a dog twitches an ear (~every 15s at 60fps)
let earDuration = 400; // How long a twitch lasts (two quick flicks), in milliseconds
let earAngle = 0.35; // How far the ear flicks, in radians
let stretchChance = 1 / 1200; // Chance per frame a dog stretches (~every 20s at 60fps)
let stretchDuration = 1400; // How long a stretch lasts (lean one way, then the other), in milliseconds
let stretchShift = 15; // How far the body leans forwards and backwards over its feet
let browChance = 1 / 720; // Chance per frame a dog twitches its eyebrow (~every 12s at 60fps)
let browDuration = 500; // How long an eyebrow twitch lasts, in milliseconds
let breathDepth = 5; // How far the back rises (and the belly drops a little less) with each breath
let breathPeriod = [3000, 4500]; // Each dog takes a breath every 3-4.5 seconds
let dogMargin = 20;
let dogColumns = 1;
let dogRows = 1;
var scaleDog;
let dogCoatColorArray = [
  "#FFFFFF",
  "#999999",
  "#ffda3b",
  "#b08f4d",
  "#996633",
  "#663300",
  "#542f23",
  "#333333",
];
let topRow = 70; // Dogs are drawn below the buttons
//#endregion

// *** SETUP ***
// ------------------------------------

function setup() {
  // put setup code here
  createCanvas(windowWidth, windowHeight);
  noStroke();
  background(100);
  prepareDog(); // Start with one dog (dogColumns and dogRows are both 1)
}

// EVENT windowResized
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  noStroke();
  background(100);
}

// *** DRAW ***
// --------------------------------------

function draw() {
  background(100);
  drawDogs();

  // Col & Row UI Backgrounds
  fill(255);
  rect(150, 30, 65, 20);
  rect(225, 30, 65, 20);

  // Button Backgounds
  fill(120);
  rect(50, 30, 90, 20);
  rect(150, 30, 20, 20);
  rect(195, 30, 20, 20);
  rect(225, 30, 20, 20);
  rect(270, 30, 20, 20);
  text(dogColumns, 173, 34, 20, 30);
  text(dogRows, 247, 34, 20, 30);

  // Button Foregrounds
  fill(250);
  textSize(12);
  textAlign(CENTER);
  text("Create Dog", 50, 34, 90, 30);
  text("<", 150, 34, 20, 30);
  text(">", 195, 34, 20, 30);
  text("˅", 225, 34, 20, 30);
  text("˄", 270, 34, 20, 30);

  noStroke();
  
}

// Create a new set of dogs, one per grid cell
function prepareDog() {
  dogs = [];
  for (let n = 0; n < dogColumns * dogRows; n++) {
    // Math.random, not p5's random(): drawDogs() reseeds p5's random() every frame
    dogs.push({
      seed: Math.floor(Math.random() * 1e9),
      wagStart: -Infinity,
      earStart: -Infinity,
      earDirection: 1,
      stretchStart: -Infinity,
      stretchDirection: 1,
      browStart: -Infinity,
      browKind: 0,
      // Each dog breathes at its own pace, starting at a random point in a breath
      breathPeriod: breathPeriod[0] + Math.random() * (breathPeriod[1] - breathPeriod[0]),
      breathPhase: Math.random(),
    });
  }
}

// Draw all the dogs. The area below the buttons is split into
// dogColumns x dogRows equal cells, and each dog is drawn centred in its cell.
function drawDogs() {
  let areaX = dogMargin;
  let areaY = topRow;
  let areaW = width - dogMargin * 2;
  let areaH = height - topRow - dogMargin;
  let cellW = areaW / dogColumns;
  let cellH = areaH / dogRows;

  // Largest scale at which a full-size dog fits inside one cell
  scaleDog = min(cellW / dogBounds.w, cellH / dogBounds.h);

  dogs.forEach((dog, n) => {
    let i = n % dogColumns;
    let j = floor(n / dogColumns);
    let centreX = areaX + cellW * (i + 0.5);
    let centreY = areaY + cellH * (j + 0.5);

    // Same seed every frame, so the dog keeps the same shape and colours
    randomSeed(dog.seed);
    let dogCoatColor = random(dogCoatColorArray);
    // Each dog is randomly between half and full size
    let thisDogScale = scaleDog / random(1, 2);

    push();
    translate(centreX, centreY);
    scale(thisDogScale);
    translate(
      -(dogBounds.x + dogBounds.w / 2),
      -(dogBounds.y + dogBounds.h / 2)
    );
    createDog(0, 0, dogCoatColor, {
      tailWag: tailWag(dog),
      earTwitch: earTwitch(dog),
      stretch: stretch(dog),
      brow: eyebrowTwitch(dog),
      breath: breath(dog),
    });
    pop();
  });
}

// Every so often a dog starts wagging its tail. Returns the tail's current
// swing, in radians: quick wags that die away over wagDuration.
function tailWag(dog) {
  let t = millis() - dog.wagStart;
  if (t > wagDuration && Math.random() < wagChance) {
    dog.wagStart = millis();
    t = 0;
  }
  if (t > wagDuration) return 0;
  return sin((t / 1000) * TWO_PI * wagSpeed) * wagAngle * (1 - t / wagDuration);
}

// Every so often a dog twitches an ear. Returns the ear's current turn, in
// radians: two quick flicks out and back over earDuration.
function earTwitch(dog) {
  let t = millis() - dog.earStart;
  if (t > earDuration && Math.random() < earChance) {
    dog.earStart = millis();
    dog.earDirection = Math.random() < 0.5 ? -1 : 1;
    t = 0;
  }
  if (t > earDuration) return 0;
  return dog.earDirection * earAngle * Math.abs(sin((TWO_PI * t) / earDuration));
}

// Every so often a dog stretches: its feet stay put while its body sways
// forwards and backwards over them (or backwards then forwards) and settles.
// Returns how far the body is currently shifted.
function stretch(dog) {
  let t = millis() - dog.stretchStart;
  if (t > stretchDuration && Math.random() < stretchChance) {
    dog.stretchStart = millis();
    dog.stretchDirection = Math.random() < 0.5 ? -1 : 1;
    t = 0;
  }
  if (t > stretchDuration) return 0;
  let k = t / stretchDuration;
  // One sway each way, starting and ending gently; 0.77 is its peak, so the
  // furthest lean is stretchShift
  let amount = (sin(TWO_PI * k) * sin(PI * k)) / 0.77;
  return dog.stretchDirection * stretchShift * amount;
}

// Dogs breathe all the time. Returns how far the back is currently raised:
// 0 when breathed out, up to breathDepth when breathed in.
function breath(dog) {
  let k = millis() / dog.breathPeriod + dog.breathPhase;
  return (breathDepth * (1 - cos(TWO_PI * k))) / 2;
}

// The eyebrow twitches. Each returns how far the front end (nearest the nose)
// and back end of the brow move down (negative is up), for k going 0 to 1.
// The front end sits on the top edge of the head, so it barely rises.
let eyebrowTwitches = [
  // Raise: the brow lifts and drops
  (k) => ({ front: -3 * sin(PI * k), back: -8 * sin(PI * k) }),
  // Double raise: two quick lifts
  (k) => ({ front: -3 * Math.abs(sin(TWO_PI * k)), back: -7 * Math.abs(sin(TWO_PI * k)) }),
  // Quizzical: the brow flattens, front down and back up
  (k) => ({ front: 3 * sin(PI * k), back: -10 * sin(PI * k) }),
  // Sad: the back end droops
  (k) => ({ front: 0, back: 8 * sin(PI * k) }),
  // Frown: the brow drops, the front end further
  (k) => ({ front: 7 * sin(PI * k), back: 3 * sin(PI * k) }),
];

// Every so often a dog twitches its eyebrow, using one of eyebrowTwitches
// picked at random. Returns how far each end of the brow is moved.
function eyebrowTwitch(dog) {
  let t = millis() - dog.browStart;
  if (t > browDuration && Math.random() < browChance) {
    dog.browStart = millis();
    dog.browKind = Math.floor(Math.random() * eyebrowTwitches.length);
    t = 0;
  }
  if (t > browDuration) return { front: 0, back: 0 };
  return eyebrowTwitches[dog.browKind](t / browDuration);
}

// Draw a dog. The dog is drawn in its own coordinate space, roughly inside
// dogBounds, relative to (originX, originY). tailWag is the tail's current
// swing in radians.
function createDog(originX, originY, dogCoatColor, pose = {}) {
  let tailWag = pose.tailWag || 0;
  let earTwitch = pose.earTwitch || 0;
  let bodyShift = pose.stretch || 0; // Moves everything except the feet
  let brow = pose.brow || { front: 0, back: 0 };
  let breathIn = pose.breath || 0; // Raises the back, lowers the belly a little


  //BODY DIMENSIONS
  let ptStartX = originX + 100 + bodyShift;
  let ptStartY = originY + 100 + random(-100, 30);
  let BackHandle1X = originX + 0 + random(-0, 0) + bodyShift;
  let BackHandle1Y = originY + 200 + random(-50, 50) - breathIn;
  let BackHandle2X = originX + 400 + random(-0, 0) + bodyShift;
  let BackHandle2Y = originY + 200 + random(-50, 50) - breathIn;
  let ptNeckPositionX = originX + 500 + random(-80, 80) + bodyShift; // Head, ears, collar and eye follow
  let ptNeckPositionY = originY + 100;
  let ptFrontFootX = originX + 500;
  let ptFrontFootY = originY + 400;
  let BellyHandle1X = originX + 400 + random(-100, 100) + bodyShift;
  let BellyHandle1Y = originY + 300 + random(-100, 100) + breathIn * 0.6;
  let BellyHandle2X = originX + 200 + random(-100, 100) + bodyShift;
  let BellyHandle2Y = originY + 150 + random(-100, 100) + breathIn * 0.6;
  let ptBackFootX = originX + 100;
  let ptBackFootY = originY + 400;

  //HEAD DIMENSIONS
  let headStartX = ptNeckPositionX + random(-30, -50);
  let headStartY = ptNeckPositionY + random(-50, -70);
  let head2X = headStartX + random(150, 170);
  let head2Y = headStartY + random(30, 50);
  let head3X = headStartX + random(140, 160);
  let head3Y = headStartY + random(90, 110);
  let head4X = headStartX + random(-10, 30);
  let head4Y = headStartY + random(80, 100);

  //SHADOW
  fill(0, 0, 0, 50);
  ellipseMode(CORNER);
  ellipse(ptBackFootX, ptBackFootY - 10, ptFrontFootX - ptBackFootX, 40);

  //BODY BACKGROUND
  fill(dogCoatColor);
  drawBody(
    ptStartX, ptStartY,
    BackHandle1X + 10, BackHandle1Y,
    BackHandle2X, BackHandle2Y,
    ptNeckPositionX, ptNeckPositionY,
    ptFrontFootX - 50, ptFrontFootY - 10,
    BellyHandle1X + 10, BellyHandle1Y,
    BellyHandle2X, BellyHandle2Y,
    ptBackFootX + 20, ptBackFootY - 10,
    tailWag
  );

  //BODY BACKGROUND SHADOW
  fill(color(0, 0, 0, 150));
  drawBody(
    ptStartX, ptStartY,
    BackHandle1X + 10, BackHandle1Y,
    BackHandle2X, BackHandle2Y,
    ptNeckPositionX, ptNeckPositionY,
    ptFrontFootX - 50, ptFrontFootY - 10,
    BellyHandle1X + 10, BellyHandle1Y,
    BellyHandle2X, BellyHandle2Y,
    ptBackFootX + 20, ptBackFootY - 10,
    tailWag
  );

  //BODY FOREGROUND
  fill(dogCoatColor);
  drawBody(
    ptStartX, ptStartY,
    BackHandle1X + random(10), BackHandle1Y,
    BackHandle2X, BackHandle2Y,
    ptNeckPositionX, ptNeckPositionY,
    ptFrontFootX, ptFrontFootY,
    BellyHandle1X + random(10), BellyHandle1Y,
    BellyHandle2X, BellyHandle2Y,
    ptBackFootX, ptBackFootY,
    tailWag
  );

  //HEAD
  fill(dogCoatColor);
  beginShape();
  vertex(headStartX, headStartY);
  vertex(head2X, head2Y);
  vertex(head3X, head3Y);
  vertex(head4X, head4Y);
  vertex(headStartX, headStartY);
  endShape();

  //COLLAR
  fill(color(random(255), random(255), random(255)));
  beginShape();
  vertex(ptNeckPositionX - 60, ptNeckPositionY);
  vertex(ptNeckPositionX + 40, ptNeckPositionY + 40);
  vertex(ptNeckPositionX + 35, ptNeckPositionY + 55);
  vertex(ptNeckPositionX - 65, ptNeckPositionY + 15);
  vertex(ptNeckPositionX - 60, ptNeckPositionY);
  endShape();

  //NOSE
  fill(0);
  beginShape();
  vertex(head2X, head2Y);
  vertex(head2X, head2Y + 20);
  vertex(head2X - 20, head2Y - 5);
  vertex(head2X, head2Y);
  endShape();

  //EAR
  fill(dogCoatColor);
  let earPoint1X = headStartX - random(-100, 100);
  let earPoint1Y;

  if (earPoint1X > headStartX) {
    earPoint1Y = headStartY - random(0, 100);
  } else {
    earPoint1Y = headStartY - random(-100, 100);
  }

  // To twitch, the ear's two outer points turn around where it meets the head
  let earHinge = [headStartX, headStartY];
  let earTip1 = rotateAround([earPoint1X, earPoint1Y], earHinge, earTwitch);
  let earTip2 = rotateAround([earPoint1X + 50, earPoint1Y - 5], earHinge, earTwitch);

  beginShape();
  vertex(headStartX, headStartY);
  vertex(earTip1[0], earTip1[1]);
  vertex(earTip2[0], earTip2[1]);
  vertex(headStartX + 10, headStartY + 10);
  endShape();

  //EYE (EYEBROW)
  stroke(0);
  strokeWeight(4);
  let eyeStartX = headStartX + (head2X - headStartX) / 2;
  let eyeStartY = headStartY + (head2Y - headStartY) / 2;
  beginShape();
  vertex(eyeStartX + 5, eyeStartY - 5 + brow.front);
  vertex(eyeStartX - 25, eyeStartY + 25 + brow.back);
  endShape();
  noStroke();

  //BEZIER HANDLE
  // fill(0,300,0);
  // ellipse(BackHandle1X, BackHandle1Y, 5, 5);
  // ellipse(BackHandle2X, BackHandle2Y, 5, 5);
  // fill(0,0,300);
  // ellipse(BellyHandle1X, BellyHandle1Y, 5, 5);
  // ellipse(BellyHandle2X, BellyHandle2Y, 5, 5);
}

// Draw one layer of the dog's body: the back curve from the tail tip to the
// neck, down to the front foot, the belly curve to the back foot, then a
// straight line back up to the tail tip.
//
// The tail is the loop where that straight back-leg line crosses the back
// curve. To wag, the body is split at that crossing (the base of the tail) and
// only the part beyond it, the tail, is rotated by tailWag around it.
function drawBody(
  tipX, tipY, h1X, h1Y, h2X, h2Y, neckX, neckY,
  frontX, frontY, bh1X, bh1Y, bh2X, bh2Y, footX, footY, tailWag
) {
  let back = [[tipX, tipY], [h1X, h1Y], [h2X, h2Y], [neckX, neckY]];
  let t = tailBaseOnBack(back, [footX, footY], [tipX, tipY]);
  let base = null;

  beginShape();
  if (t === null) {
    // No crossing, so no tail loop to wag: draw the body as it is
    vertex(tipX, tipY);
    bezierVertex(h1X, h1Y, h2X, h2Y, neckX, neckY);
  } else {
    let [tail, rest] = splitBezier(back, t);
    base = rest[0];
    let [tip, c1, c2] = [tail[0], tail[1], tail[2]].map((p) =>
      rotateAround(p, base, tailWag)
    );
    vertex(tip[0], tip[1]);
    bezierVertex(c1[0], c1[1], c2[0], c2[1], base[0], base[1]);
    bezierVertex(rest[1][0], rest[1][1], rest[2][0], rest[2][1], neckX, neckY);
    tipX = tip[0];
    tipY = tip[1];
  }
  vertex(frontX, frontY);
  bezierVertex(bh1X, bh1Y, bh2X, bh2Y, footX, footY);
  if (base) vertex(base[0], base[1]); // Leg line stays put up to the tail base
  vertex(tipX, tipY);
  endShape();
}

// Where along the back curve (0-1) it crosses the straight line from the back
// foot to the tail tip, i.e. the base of the tail. null if it doesn't.
function tailBaseOnBack(back, foot, tip) {
  let side = (p) =>
    (tip[0] - foot[0]) * (p[1] - foot[1]) - (tip[1] - foot[1]) * (p[0] - foot[0]);
  let steps = 100;
  let prevT = 0.01;
  let prevSide = side(bezierAt(back, prevT));
  for (let n = 2; n <= steps; n++) {
    let t = n / steps;
    let s = side(bezierAt(back, t));
    if (Math.sign(s) !== Math.sign(prevSide)) {
      // Narrow down the crossing
      let lo = prevT, hi = t;
      for (let k = 0; k < 20; k++) {
        let mid = (lo + hi) / 2;
        if (Math.sign(side(bezierAt(back, mid))) === Math.sign(prevSide)) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
    prevT = t;
    prevSide = s;
  }
  return null;
}

// Point at t along a cubic bezier given as [start, handle1, handle2, end]
function bezierAt(b, t) {
  return splitBezier(b, t)[1][0];
}

// Split a cubic bezier at t into two beziers that together trace the same curve
function splitBezier(b, t) {
  let mix = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let ab = mix(b[0], b[1]), bc = mix(b[1], b[2]), cd = mix(b[2], b[3]);
  let abc = mix(ab, bc), bcd = mix(bc, cd);
  let mid = mix(abc, bcd);
  return [
    [b[0], ab, abc, mid],
    [mid, bcd, cd, b[3]],
  ];
}

// Rotate point p around centre c by angle (radians)
function rotateAround(p, c, angle) {
  let dx = p[0] - c[0], dy = p[1] - c[1];
  return [
    c[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
    c[1] + dx * Math.sin(angle) + dy * Math.cos(angle),
  ];
}

// *** EVENTS ***
// --------------------------------

// EVENT mousePressed
function mousePressed() {
  if (overRect(50, 30, 90, 20)) {
    prepareDog();
  } else if (overRect(150, 30, 20, 20)) {
    //Decrease column
    dogColumns--;
    if (dogColumns < 1) dogColumns = 1;
    prepareDog();
  } else if (overRect(195, 30, 20, 20)) {
    //Increase column
    dogColumns++;
    if (dogColumns < 1) dogColumns = 1;
    prepareDog();
  } else if (overRect(225, 30, 20, 20)) {
    //Decrease Row
    dogRows--;
    if (dogRows < 1) dogRows = 1;
    prepareDog();
  } else if (overRect(270, 30, 20, 20)) {
    //Increase Row
    dogRows++;
    if (dogRows < 1) dogRows = 1;
    prepareDog();
  }
}

// *** UTILITY ***
// --------------------------

// Figure out if the mouse is over a given region of the screen
function overRect(x, y, width, height) {
  if (
    mouseX >= x &&
    mouseX <= x + width &&
    mouseY >= y &&
    mouseY <= y + height
  ) {
    return true;
  } else {
    return false;
  }
}