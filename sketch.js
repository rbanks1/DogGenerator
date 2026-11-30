// DOG GENERATOR. Copyright 2020. Richard Banks
// Automatically generates a randomly shaped and coloured dog, of a chosen type
// (terriers, hounds and so on) or a mix

//#region GLOBAL VARIABLES
let rectOver = false;
// The area a dog can occupy in its own drawing coordinates. Each dog is
// centred on dogCentreX(traits); halfWidth is the furthest any type reaches
// either side of that (long dogs, low tails, and the nose when leaning
// forwards), and y and h cover the tallest ears raised mid-twitch down to the
// shadow below the feet at y=400.
let dogBounds = { halfWidth: 460, y: -170, h: 610 };
// The dogs currently on screen. Each has a random seed, so it can be redrawn
// every frame with exactly the same shape, plus the state of its tail wag,
// ear twitch, lean, head position, eyebrow twitch and breathing.
let dogs = [];
let wagChance = 1 / 600; // Chance per frame a still dog starts wagging (~every 10s at 60fps)
let wagDuration = 1200; // How long a wag lasts, in milliseconds
let wagSpeed = 4; // Wags per second
let wagAngle = 0.5; // How far the tail swings either way, in radians
let earChance = 1 / 900; // Chance per frame a dog twitches an ear (~every 15s at 60fps)
let earDuration = 400; // How long a twitch lasts (two quick flicks), in milliseconds
let earAngle = 0.35; // How far the ear flicks, in radians
let leanChance = 1 / 600; // Chance per frame a dog shifts its lean (~every 10s at 60fps)
let leanDuration = 1500; // How long the body takes to settle into a new lean, in milliseconds
let leanRange = 25; // Furthest the body ever leans forwards or backwards over its feet
let leanMinChange = 10; // Each new lean is at least this far from the last, so it shows
let headChance = 1 / 900; // Chance per frame a dog moves its head (~every 15s at 60fps)
let headDuration = 600; // How long the head takes to move, in milliseconds
let headAngle = 0.15; // Furthest the head ever tilts up or down, in radians
let headShift = 6; // Furthest the head ever moves in any direction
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
let topRow = 70; // Dogs are drawn below the buttons (see controlsBottom())

// Dog types, picked with the Type button. Each gives the ranges its dogs'
// build is picked from (in the dog's own drawing units, where a dog stands on
// the ground at y=400), and the ear, tail and marking styles it can have.
//   length:   distance between the back and front feet
//   legs:     height of the belly arch above the ground (leg length)
//   depth:    height of the back above the belly
//   tuck:     how much higher the belly is at the back than the chest
//   legWidth: how thick the legs are (how far in from the feet the belly arch starts)
//   neckRise: height of the neck above the back
//   headSize: size of the head
//   snout:    0 is a flat face, 1 a long muzzle
//   jaw:      how deep the head is under the eye; below 1 for a narrow muzzle
//             (optional, 1 if left out)
//   slim:     a deep chest sweeping up to a slim, tucked-up waist, instead of a
//             single arch between the legs (optional)
//   size:     how much smaller than full size the dog is drawn (1 is full size)
let dogTypes = [
  { name: "All" }, // A mix of all the types below
  {
    name: "Terriers",
    length: [300, 380], legs: [110, 160], depth: [70, 105], legWidth: [0.15, 0.3], tuck: [0, 30], neckRise: [70, 110],
    headSize: [0.9, 1.1], snout: [0.7, 1],
    ears: ["prick", "fold"], tails: ["up", "stub"], markings: ["none", "saddle", "chest", "face"],
    size: [1.1, 1.7],
  },
  {
    name: "Hounds",
    length: [380, 470], legs: [100, 150], depth: [85, 120], legWidth: [0.15, 0.3], tuck: [0, 30], neckRise: [60, 90],
    headSize: [1, 1.15], snout: [0.75, 1],
    ears: ["drop"], tails: ["up"], markings: ["saddle", "saddle", "chest", "socks", "spots", "none"],
    size: [1, 1.5],
  },
  {
    name: "Greyhounds", // And other sighthounds: whippets, salukis, lurchers
    length: [390, 470], legs: [195, 235], depth: [50, 70], legWidth: [0.04, 0.08], tuck: [110, 150], neckRise: [80, 120],
    headSize: [0.85, 0.95], snout: [1.1, 1.3], jaw: [0.5, 0.62], slim: true,
    ears: ["fold"], tails: ["low"], markings: ["none", "none", "chest", "socks"],
    size: [1, 1.4],
  },
  {
    name: "Spitz",
    length: [340, 410], legs: [140, 180], depth: [90, 120], legWidth: [0.15, 0.3], tuck: [0, 20], neckRise: [70, 100],
    headSize: [1, 1.15], snout: [0.5, 0.75],
    ears: ["prick"], tails: ["curl"], markings: ["chest", "socks", "face", "none"],
    size: [1, 1.5],
  },
  {
    name: "Toys",
    length: [260, 320], legs: [90, 130], depth: [60, 90], legWidth: [0.12, 0.25], tuck: [0, 30], neckRise: [50, 80],
    headSize: [1.25, 1.45], snout: [0.3, 0.6],
    ears: ["prick", "drop"], tails: ["up", "curl"], markings: ["none", "chest", "face"],
    size: [1.7, 2.3],
  },
  {
    name: "Bulldogs",
    length: [310, 380], legs: [80, 120], depth: [110, 150], legWidth: [0.2, 0.35], tuck: [0, 20], neckRise: [40, 70],
    headSize: [1.2, 1.4], snout: [0, 0.25],
    ears: ["fold", "drop"], tails: ["stub", "low"], markings: ["chest", "face", "spots", "none"],
    size: [1.1, 1.6],
  },
  {
    name: "Long & low",
    length: [440, 540], legs: [45, 80], depth: [70, 100], legWidth: [0.12, 0.22], tuck: [0, 15], neckRise: [60, 90],
    headSize: [0.95, 1.1], snout: [0.7, 1],
    ears: ["drop", "prick"], tails: ["low", "up"], markings: ["none", "chest", "socks"],
    size: [1, 1.5],
  },
];
let dogType = 0; // Which of dogTypes the Type button is set to
// Marking colours: light coats get dark markings and dark coats light ones
let lightCoats = ["#FFFFFF", "#999999", "#ffda3b", "#b08f4d"];
let darkMarkingColors = ["#333333", "#542f23", "#663300"];
let lightMarkingColors = ["#FFFFFF", "#f2e6d0", "#d9b77e"];
//#endregion

// *** SETUP ***
// ------------------------------------

function setup() {
  // put setup code here
  pixelDensity(min(displayDensity(), 2)); // Sharp on phones without drawing 9x the pixels
  createCanvas(windowWidth, windowHeight);
  noStroke();
  background(100);
  loadSettings(); // Rows, columns and type from the last visit, if any
  setupControls();
  prepareDog();
}

// The buttons and menu above the dogs are HTML (see index.html), so they work
// with touch, keyboard and screen readers, and can wrap on a narrow screen.
// Each button changes the grid or type and makes a new set of dogs.
function setupControls() {
  let menu = document.getElementById("type");
  dogTypes.forEach((type, n) => {
    let option = document.createElement("option");
    option.value = n;
    option.textContent = n === 0 ? "All types" : type.name;
    menu.appendChild(option);
  });
  menu.value = dogType;
  menu.addEventListener("change", () => {
    dogType = Number(menu.value);
    prepareDog();
  });

  let onClick = (id, action) =>
    document.getElementById(id).addEventListener("click", () => {
      action();
      prepareDog();
    });
  onClick("create", () => {});
  onClick("fewer-columns", () => (dogColumns = max(1, dogColumns - 1)));
  onClick("more-columns", () => (dogColumns = min(50, dogColumns + 1)));
  onClick("fewer-rows", () => (dogRows = max(1, dogRows - 1)));
  onClick("more-rows", () => (dogRows = min(50, dogRows + 1)));
}

// Where the dogs can start: just below the controls, which take more room on
// a phone (bigger buttons, and the menu may wrap onto a second line)
function controlsBottom() {
  let controls = document.getElementById("controls");
  return controls ? controls.getBoundingClientRect().bottom + 20 : topRow;
}

// The browser remembers the rows, columns and dog type between visits and
// refreshes, under this key
let settingsKey = "dogGenerator.settings";

// Restore the rows, columns and dog type saved by saveSettings(), ignoring
// anything missing or invalid
function loadSettings() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(settingsKey));
  } catch (e) {
    return; // Storage unavailable (e.g. blocked) or not valid JSON
  }
  if (!saved) return;
  let whole = (n, lowest, highest) => Number.isInteger(n) && n >= lowest && n <= highest;
  if (whole(saved.columns, 1, 50)) dogColumns = saved.columns;
  if (whole(saved.rows, 1, 50)) dogRows = saved.rows;
  let renamed = { Sighthounds: "Greyhounds" }; // Types saved under an old name
  let type = dogTypes.findIndex((t) => t.name === (renamed[saved.type] || saved.type));
  if (type >= 0) dogType = type;
}

// Remember the rows, columns and dog type for the next visit or refresh
function saveSettings() {
  try {
    localStorage.setItem(
      settingsKey,
      JSON.stringify({ columns: dogColumns, rows: dogRows, type: dogTypes[dogType].name })
    );
  } catch (e) {
    // Storage unavailable (e.g. blocked): the settings just aren't remembered
  }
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

  noStroke();
  
}

// Create a new set of dogs, one per grid cell
function prepareDog() {
  saveSettings();
  document.getElementById("columns").value = dogColumns;
  document.getElementById("rows").value = dogRows;
  dogs = [];
  for (let n = 0; n < dogColumns * dogRows; n++) {
    // Math.random, not p5's random(): drawDogs() reseeds p5's random() every frame
    dogs.push({
      seed: Math.floor(Math.random() * 1e9),
      // "All" gives each dog a random type
      type:
        dogType === 0
          ? 1 + Math.floor(Math.random() * (dogTypes.length - 1))
          : dogType,
      wagStart: -Infinity,
      earStart: -Infinity,
      earDirection: 1,
      // Lean and head position: each eases from one resting pose to the next
      lean: settled({ shift: 0 }),
      head: settled({ angle: 0, dx: 0, dy: 0 }),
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
  let areaY = controlsBottom();
  let areaW = width - dogMargin * 2;
  let areaH = height - areaY - dogMargin;
  let cellW = areaW / dogColumns;
  let cellH = areaH / dogRows;

  // Largest scale at which a full-size dog fits inside one cell
  scaleDog = min(cellW / (2 * dogBounds.halfWidth), cellH / dogBounds.h);

  dogs.forEach((dog, n) => {
    let i = n % dogColumns;
    let j = floor(n / dogColumns);
    let centreX = areaX + cellW * (i + 0.5);
    let centreY = areaY + cellH * (j + 0.5);

    // Same seed every frame, so the dog keeps the same shape and colours
    randomSeed(dog.seed);
    let traits = makeTraits(dogTypes[dog.type]);
    let thisDogScale = scaleDog / traits.size;

    push();
    translate(centreX, centreY);
    scale(thisDogScale);
    translate(-dogCentreX(traits), -(dogBounds.y + dogBounds.h / 2));
    createDog(0, 0, traits, {
      tailWag: tailWag(dog),
      earTwitch: earTwitch(dog),
      lean: drift(dog.lean, leanChance, leanDuration, () => newLean(dog.lean.to.shift)).shift,
      head: drift(dog.head, headChance, headDuration, () => ({
        angle: (Math.random() * 2 - 1) * headAngle,
        dx: (Math.random() * 2 - 1) * headShift,
        dy: (Math.random() * 2 - 1) * headShift,
      })),
      brow: eyebrowTwitch(dog),
      breath: breath(dog),
    });
    pop();
  });
}

// Where a dog is centred across its cell, in its own drawing coordinates:
// just behind halfway between its feet, which balances its head in front
// against its tail behind
function dogCentreX(traits) {
  return 100 + traits.length / 2 + 8;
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

// A pose that eases from one resting position to another and stays there,
// e.g. settled({ shift: 0 }). Used for the lean and the head position.
function settled(values) {
  return { from: values, to: values, start: -Infinity };
}

// Every so often (chance per frame), move a settled pose to a new resting
// position from pickTarget(), easing there over duration. Returns the pose's
// current values.
function drift(pose, chance, duration, pickTarget) {
  let t = millis() - pose.start;
  if (t > duration && Math.random() < chance) {
    pose.from = pose.to;
    pose.to = pickTarget();
    pose.start = millis();
    t = 0;
  }
  let k = min(t / duration, 1);
  k = k * k * (3 - 2 * k); // Ease in and out
  let now = {};
  for (let key in pose.to) now[key] = lerp(pose.from[key], pose.to[key], k);
  return now;
}

// A new lean, anywhere within leanRange of upright but at least leanMinChange
// away from the current lean
function newLean(current) {
  let shift;
  do {
    shift = (Math.random() * 2 - 1) * leanRange;
  } while (Math.abs(shift - current) < leanMinChange);
  return { shift };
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

// Pick a dog's build, colours and styles from its type's ranges. Uses p5's
// random(), which drawDogs() seeds per dog, so the same dog comes out every frame.
function makeTraits(type) {
  let pick = (range) => random(range[0], range[1]);
  let coat = random(dogCoatColorArray);
  return {
    coat: coat,
    markingColor: random(lightCoats.includes(coat) ? darkMarkingColors : lightMarkingColors),
    // Chest bibs are always pale (tan on a white dog)
    bibColor: coat === "#FFFFFF" ? "#d9b77e" : random(lightMarkingColors),
    size: pick(type.size),
    length: pick(type.length),
    legs: pick(type.legs),
    depth: pick(type.depth),
    tuck: pick(type.tuck),
    legWidth: pick(type.legWidth),
    neckRise: pick(type.neckRise),
    headSize: pick(type.headSize),
    snout: pick(type.snout),
    jaw: type.jaw ? pick(type.jaw) : 1,
    slim: !!type.slim,
    ear: random(type.ears),
    tail: random(type.tails),
    marking: random(type.markings),
  };
}

// Draw a dog. The dog is drawn in its own coordinate space, standing on the
// ground at y=400 with its back foot at x=100, inside dogBounds. traits (from
// makeTraits) give its build; pose gives its current animation.
function createDog(originX, originY, traits, pose = {}) {
  let tailWag = pose.tailWag || 0;
  let earTwitch = pose.earTwitch || 0;
  let bodyShift = pose.lean || 0; // Moves everything except the feet
  let headPose = pose.head || { angle: 0, dx: 0, dy: 0 };
  let brow = pose.brow || { front: 0, back: 0 };
  let breathIn = pose.breath || 0; // Raises the back, lowers the belly a little
  let dogCoatColor = traits.coat;
  let s = traits.headSize;

  //BODY DIMENSIONS
  // The belly arch peaks traits.legs above the ground, the back is
  // traits.depth above that, and the neck traits.neckRise above the back
  let ptBackFootX = originX + 100;
  let ptBackFootY = originY + 400;
  let ptFrontFootX = ptBackFootX + traits.length;
  let ptFrontFootY = ptBackFootY;
  let bellyY = ptBackFootY - traits.legs;
  let backY = bellyY - traits.depth;
  // The tail grows from the top back corner of the rump
  let rumpX = ptBackFootX + random(-10, 5) + bodyShift;
  let tail = tailFor(traits.tail, rumpX, backY);
  let BackHandle1X = ptBackFootX + traits.length * 0.3 + bodyShift;
  let BackHandle1Y = backY + random(-10, 40) - breathIn;
  let BackHandle2X = ptBackFootX + traits.length * 0.75 + bodyShift;
  let BackHandle2Y = backY + random(-10, 40) - breathIn;
  let ptNeckPositionX = ptFrontFootX + random(-50, 40) + bodyShift; // Head, ears, collar and eye follow
  let ptNeckPositionY = backY - traits.neckRise;
  // The belly curve peaks about halfway between its handles' height and the
  // ground; the chest end is lower and the waist higher by traits.tuck
  let bellyHandleY = (bellyY - 0.25 * ptBackFootY) / 0.75;
  let BellyHandle1X = ptFrontFootX - traits.length * traits.legWidth * random(0.8, 1.2) + bodyShift;
  let BellyHandle1Y = min(bellyHandleY + traits.tuck, ptFrontFootY - 10) + breathIn * 0.6;
  let BellyHandle2X = ptBackFootX + traits.length * traits.legWidth * random(0.8, 1.2) + bodyShift;
  let BellyHandle2Y = max(bellyHandleY - traits.tuck, backY + 10) + breathIn * 0.6;
  // A slim dog's underline instead: a thin front leg up to the elbow, a deep
  // chest sweeping up to a high, tucked-up waist, then down the front of the
  // back leg. Given the front foot and back foot points, as drawing steps.
  let slimBelly = null;
  if (traits.slim) {
    let L = traits.length;
    let elbow = [ptFrontFootX - L * traits.legWidth * 1.6 + bodyShift, ptFrontFootY - traits.legs * random(0.42, 0.5)];
    let waist = [ptBackFootX + L * random(0.28, 0.36) + bodyShift, backY + traits.depth * 1.1 + breathIn * 0.6];
    slimBelly = (front, foot) => [
      ["b", front[0] - L * traits.legWidth * 0.5, front[1] - traits.legs * 0.4, elbow[0] + L * 0.02, elbow[1] + 20, elbow[0], elbow[1]],
      ["b", elbow[0] - L * 0.25, elbow[1] + 15, waist[0] + L * 0.2, waist[1] + 15, waist[0], waist[1]],
      ["b", waist[0] - L * 0.12, waist[1] + 30, foot[0] + L * traits.legWidth * 1.2, foot[1] - traits.legs * 0.45, foot[0], foot[1]],
    ];
  }

  //HEAD DIMENSIONS
  // traits.snout sets how far the nose sticks out: a long muzzle or a flat face
  let muzzle = 70 + 90 * traits.snout;
  let headStartX = ptNeckPositionX - random(30, 50) * s;
  let headStartY = ptNeckPositionY - random(50, 70) * s * traits.jaw; // A shallower head sits lower, so it still meets the neck
  let head2X = headStartX + (muzzle + random(0, 20)) * s;
  let head2Y = headStartY + (random(30, 50) + (1 - traits.snout) * 25) * s;
  let head3X = headStartX + (muzzle - 10 - (1 - traits.snout) * 10 + random(-10, 10)) * s;
  let head3Y = headStartY + random(90, 110) * s * traits.jaw;
  let head4X = headStartX + random(-10, 30) * s;
  let head4Y = headStartY + random(80, 100) * s * traits.jaw;
  // Moving the head: everything on it (ears, eyebrow, nose) tilts around the
  // back of the jaw, where the head meets the neck, then shifts
  let headPivot = [head4X, head4Y];
  let onHead = (x, y) => {
    let p = rotateAround([x, y], headPivot, headPose.angle);
    return [p[0] + headPose.dx, p[1] + headPose.dy];
  };

  //SHADOW
  fill(0, 0, 0, 50);
  ellipseMode(CORNER);
  ellipse(ptBackFootX, ptBackFootY - 10, ptFrontFootX - ptBackFootX, 40);

  //BODY BACKGROUND
  let backgroundOutline = bodyOutline(
    tail,
    BackHandle1X + 10, BackHandle1Y,
    BackHandle2X, BackHandle2Y,
    ptNeckPositionX, ptNeckPositionY,
    ptFrontFootX - 50, ptFrontFootY - 10,
    BellyHandle1X + 10, BellyHandle1Y,
    BellyHandle2X, BellyHandle2Y,
    ptBackFootX + 20, ptBackFootY - 10,
    bellyY,
    tailWag,
    slimBelly && slimBelly([ptFrontFootX - 50, ptFrontFootY - 10], [ptBackFootX + 20, ptBackFootY - 10])
  );
  fill(dogCoatColor);
  drawOutline(backgroundOutline);

  //BODY BACKGROUND SHADOW
  fill(color(0, 0, 0, 150));
  drawOutline(backgroundOutline);

  //BODY FOREGROUND
  let bodyOutlinePoints = bodyOutline(
    tail,
    BackHandle1X + random(10), BackHandle1Y,
    BackHandle2X, BackHandle2Y,
    ptNeckPositionX, ptNeckPositionY,
    ptFrontFootX, ptFrontFootY,
    BellyHandle1X + random(10), BellyHandle1Y,
    BellyHandle2X, BellyHandle2Y,
    ptBackFootX, ptBackFootY,
    bellyY,
    tailWag,
    slimBelly && slimBelly([ptFrontFootX, ptFrontFootY], [ptBackFootX, ptBackFootY])
  );
  fill(dogCoatColor);
  drawOutline(bodyOutlinePoints);

  //MARKINGS (a second colour, kept inside the body's outline)
  if (traits.marking !== "none" && traits.marking !== "face") {
    drawingContext.save();
    clipToOutline(bodyOutlinePoints);
    fill(traits.markingColor);
    if (traits.marking === "chest") {
      // Bib down the chest and the front of the front leg
      fill(traits.bibColor);
      beginShape();
      vertex(ptNeckPositionX - 30, ptNeckPositionY + 30);
      vertex(ptNeckPositionX + 150, ptNeckPositionY);
      vertex(ptFrontFootX + 100, ptFrontFootY + 20);
      vertex(ptFrontFootX - 30, ptFrontFootY + 20);
      vertex(ptFrontFootX - 60 + bodyShift, bellyY);
      endShape(CLOSE);
    } else if (traits.marking === "socks") {
      // Lower half of the legs
      rect(ptBackFootX - 200, ptFrontFootY - traits.legs * 0.5, traits.length + 400, 200);
    } else if (traits.marking === "saddle") {
      // Darker back and tail, darker still if the coat is already dark
      fill(lightCoats.includes(dogCoatColor) ? "#2b2b2b" : "#1a1a1a");
      beginShape();
      vertex(ptBackFootX - 300, backY - 400);
      vertex(ptNeckPositionX - 50, backY - 400);
      vertex(ptNeckPositionX - 50, backY + traits.depth * 0.45);
      vertex(ptBackFootX - 300, backY + traits.depth * 0.6);
      endShape(CLOSE);
    } else if (traits.marking === "spots") {
      let spots = floor(random(8, 15));
      for (let n = 0; n < spots; n++) {
        let r = random(10, 22);
        ellipse(
          ptBackFootX + random(-40, traits.length) + bodyShift,
          random(backY - 20, ptFrontFootY - traits.legs * 0.3),
          r * 2,
          r * 2
        );
      }
    }
    drawingContext.restore();
  }

  //COLLAR
  // A straight band round the neck, sloping down from the back of the neck to
  // the throat and sticking out a little at each end. It's drawn before the
  // head, so if the head hangs low it covers the collar rather than the other
  // way round.
  let jaw = onHead(head4X, head4Y); // Back of the jaw, wherever the head is
  // The throat: on the front of the neck (the line from the neck point down
  // to the front foot), below the jaw but no more than 90 below the top of the
  // neck, so a low-hanging head covers the collar rather than pushing it down
  let throatY = min(max(jaw[1] + 25, ptNeckPositionY + 60), ptNeckPositionY + 90);
  let throat = [
    lerp(ptNeckPositionX, ptFrontFootX, (throatY - ptNeckPositionY) / (ptFrontFootY - ptNeckPositionY)),
    throatY,
  ];
  // The back of the neck: on the back curve, 20 units higher than the throat,
  // but no more than 80 behind it (on dogs whose back is nearly flat at the
  // neck, that height can be far back along the body)
  let backCurve = [tail.rootTop, [BackHandle1X, BackHandle1Y], [BackHandle2X, BackHandle2Y], [ptNeckPositionX, ptNeckPositionY]];
  let backOfNeck = pointOnBackAtY(backCurve, throatY - 20);
  if (throat[0] - backOfNeck[0] > 80 * s) backOfNeck = pointOnCurveAtX(backCurve, throat[0] - 80 * s);
  fill(color(random(255), random(255), random(255)));
  drawBand(backOfNeck, throat, 15, 10, 15);

  //HEAD
  fill(dogCoatColor);
  beginShape();
  vertex(...onHead(headStartX, headStartY));
  vertex(...onHead(head2X, head2Y));
  vertex(...onHead(head3X, head3Y));
  vertex(...onHead(head4X, head4Y));
  vertex(...onHead(headStartX, headStartY));
  endShape();

  //FACE MARKING (the muzzle in the second colour)
  if (traits.marking === "face") {
    fill(traits.markingColor);
    beginShape();
    vertex(...onHead(lerp(headStartX, head2X, 0.5), lerp(headStartY, head2Y, 0.5)));
    vertex(...onHead(head2X, head2Y));
    vertex(...onHead(head3X, head3Y));
    vertex(...onHead(lerp(head4X, head3X, 0.5), lerp(head4Y, head3Y, 0.5)));
    endShape(CLOSE);
  }

  //NOSE
  fill(0);
  beginShape();
  vertex(...onHead(head2X, head2Y));
  vertex(...onHead(head2X, head2Y + 20 * s));
  vertex(...onHead(head2X - 20 * s, head2Y - 5 * s));
  vertex(...onHead(head2X, head2Y));
  endShape();

  //EAR (hanging ears are a shade darker, so they show against the head)
  fill(traits.ear === "drop" ? shade(dogCoatColor, 0.25) : dogCoatColor);
  let ear = earPointsFor(traits.ear, [headStartX, headStartY], [head2X, head2Y], s);
  // To twitch, the ear's two outer points turn around where it meets the head
  let earHinge = [headStartX, headStartY];
  let earTip1 = rotateAround(ear.tip1, earHinge, earTwitch);
  let earTip2 = rotateAround(ear.tip2, earHinge, earTwitch);

  beginShape();
  vertex(...onHead(headStartX, headStartY));
  vertex(...onHead(earTip1[0], earTip1[1]));
  vertex(...onHead(earTip2[0], earTip2[1]));
  vertex(...onHead(ear.front[0], ear.front[1]));
  endShape();

  //EYE (EYEBROW)
  stroke(0);
  strokeWeight(4);
  let eyeStartX = headStartX + (head2X - headStartX) / 2;
  let eyeStartY = headStartY + (head2Y - headStartY) / 2;
  beginShape();
  vertex(...onHead(eyeStartX + 5 * s, eyeStartY - 5 * s + brow.front));
  vertex(...onHead(eyeStartX - 25 * s, eyeStartY + 25 * s + brow.back));
  endShape();
  noStroke();
}

// The tail, for each tail style: a tapering shape growing from a root on the
// back corner of the rump (rumpX, backY), as the points the body outline
// needs. It leaves the rump at angle degrees (0 is forwards, -90 straight up,
// 180 backwards, 90 down) and bends by bend degrees by its tip.
function tailFor(kind, rumpX, backY) {
  let angle, length, width, bend;
  if (kind === "curl") {
    // Up, then curled forwards over the back
    [angle, length, width, bend] = [random(-100, -85), random(120, 150), random(22, 30), random(110, 140)];
  } else if (kind === "low") {
    // Hanging down behind, curving out a little at the end
    [angle, length, width, bend] = [random(115, 135), random(120, 160), random(16, 22), random(15, 35)];
  } else if (kind === "stub") {
    [angle, length, width, bend] = [random(-145, -120), random(20, 35), random(14, 18), 0];
  } else {
    // "up": sticking up and back
    [angle, length, width, bend] = [random(-140, -110), random(80, 130), random(18, 24), random(-15, 15)];
  }
  let rootTop = [rumpX + 4, backY + 5];
  let rootBottom = [rumpX - 4, backY + 5 + width];
  let root = [(rootTop[0] + rootBottom[0]) / 2, (rootTop[1] + rootBottom[1]) / 2];
  // Centre line: from the root, half the length in the starting direction to
  // a bend point, then half in the final direction to the tip
  let a1 = radians(angle);
  let a2 = radians(angle + bend);
  let mid = [root[0] + (length / 2) * Math.cos(a1), root[1] + (length / 2) * Math.sin(a1)];
  let tip = [mid[0] + (length / 2) * Math.cos(a2), mid[1] + (length / 2) * Math.sin(a2)];
  // Each edge curves from its side of the root to the tip, through a point
  // half the root's width from the bend point, so the tail tapers
  let edge = (side) => {
    let q = [mid[0] + (side[0] - root[0]) * 0.5, mid[1] + (side[1] - root[1]) * 0.5];
    return quadToCubic(side, q, tip);
  };
  let bottom = edge(rootBottom); // rootBottom to the tip
  let top = edge(rootTop); // rootTop to the tip
  return {
    root: root,
    rootTop: rootTop,
    rootBottom: rootBottom,
    tip: tip,
    bottom: [bottom[1], bottom[2]], // handles from rootBottom to the tip
    top: [top[2], top[1]], // handles from the tip back to rootTop
  };
}

// The two cubic bezier handles that trace the same curve as a quadratic one
// from p0 through control q to p2, as [p0, handle1, handle2, p2]
function quadToCubic(p0, q, p2) {
  return [
    p0,
    [p0[0] + (2 / 3) * (q[0] - p0[0]), p0[1] + (2 / 3) * (q[1] - p0[1])],
    [p2[0] + (2 / 3) * (q[0] - p2[0]), p2[1] + (2 / 3) * (q[1] - p2[1])],
    p2,
  ];
}

// A hex colour made darker by amount (0 to 1)
function shade(hex, amount) {
  let n = parseInt(hex.slice(1), 16);
  let channel = (shift) => Math.round(((n >> shift) & 255) * (1 - amount));
  return "#" + [16, 8, 0].map((sh) => channel(sh).toString(16).padStart(2, "0")).join("");
}

// The ear's points, for each ear style. It joins the head along the top, from
// the back of the head (headStart) to front; tip1 and tip2 are its outer end.
function earPointsFor(kind, headStart, nose, s) {
  let [hx, hy] = headStart;
  let front = [lerp(hx, nose[0], 0.3), lerp(hy, nose[1], 0.3)];
  if (kind === "fold") {
    // Up, then folded forwards
    let tip1 = [hx + random(5, 20) * s, hy - random(35, 50) * s];
    let tip2 = [hx + random(45, 60) * s, hy - random(5, 15) * s];
    return { tip1, tip2, front };
  }
  if (kind === "drop") {
    // Hanging down the side of the head
    front = [lerp(hx, nose[0], 0.25), lerp(hy, nose[1], 0.25)];
    let tip1 = [hx + random(-20, 0) * s, hy + random(70, 110) * s];
    let tip2 = [hx + random(15, 35) * s, hy + random(75, 115) * s];
    return { tip1, tip2, front };
  }
  // "prick": standing up
  let tip1 = [hx + random(-15, 10) * s, hy - random(60, 95) * s];
  let tip2 = [tip1[0] + random(15, 25) * s, tip1[1] + random(5, 15) * s];
  return { tip1, tip2, front };
}

// One layer of the dog's body, as a list of drawing steps: from the tail tip
// along the top of the tail to the rump, the back curve to the neck, down to
// the front foot, the belly curve to the back foot, the rounded back of the
// back leg up to the rump, then along the underside of the tail to its tip.
// Each step is ["v", x, y] (a point) or
// ["b", handle1X, handle1Y, handle2X, handle2Y, x, y] (a curve).
//
// To wag, the tail (its tip and the curves to it) turns by tailWag around the
// middle of its root. bellySteps, if given, replace the single belly curve
// from the front foot to the back foot (for slim dogs).
function bodyOutline(
  tail, h1X, h1Y, h2X, h2Y, neckX, neckY,
  frontX, frontY, bh1X, bh1Y, bh2X, bh2Y, footX, footY, bellyY, tailWag, bellySteps
) {
  let wag = (p) => rotateAround(p, tail.root, tailWag);
  let tip = wag(tail.tip);
  let [top1, top2] = tail.top.map(wag);
  let [bottom1, bottom2] = tail.bottom.map(wag);
  let [rootTop, rootBottom] = [tail.rootTop, tail.rootBottom];
  // The back of the back leg bulges out a little into a rump
  let rump1 = [rootBottom[0] - 10, lerp(footY, bellyY, 0.6)];
  let rump2 = [rootBottom[0] - 35, rootBottom[1] + 40];
  return [
    ["v", tip[0], tip[1]],
    ["b", top1[0], top1[1], top2[0], top2[1], rootTop[0], rootTop[1]],
    ["b", h1X, h1Y, h2X, h2Y, neckX, neckY],
    ["v", frontX, frontY],
    ...(bellySteps || [["b", bh1X, bh1Y, bh2X, bh2Y, footX, footY]]),
    ["b", rump1[0], rump1[1], rump2[0], rump2[1], rootBottom[0], rootBottom[1]],
    ["b", bottom1[0], bottom1[1], bottom2[0], bottom2[1], tip[0], tip[1]],
  ];
}

// Fill a body outline from bodyOutline() in the current fill colour
function drawOutline(steps) {
  beginShape();
  for (let step of steps) {
    if (step[0] === "v") vertex(step[1], step[2]);
    else bezierVertex(step[1], step[2], step[3], step[4], step[5], step[6]);
  }
  endShape();
}

// Limit drawing to inside a body outline from bodyOutline(), until
// drawingContext.restore()
function clipToOutline(steps) {
  drawingContext.beginPath();
  steps.forEach((step, n) => {
    if (step[0] === "v") {
      if (n === 0) drawingContext.moveTo(step[1], step[2]);
      else drawingContext.lineTo(step[1], step[2]);
    } else {
      drawingContext.bezierCurveTo(step[1], step[2], step[3], step[4], step[5], step[6]);
    }
  });
  drawingContext.closePath();
  drawingContext.clip();
}

// A straight band of the given width from a to b, sticking out past a by
// extendA and past b by extendB
function drawBand(a, b, width, extendA, extendB) {
  let length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let u = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]; // Along the band
  let n = [-u[1] * (width / 2), u[0] * (width / 2)]; // Half its width, across it
  let start = [a[0] - u[0] * extendA, a[1] - u[1] * extendA];
  let end = [b[0] + u[0] * extendB, b[1] + u[1] * extendB];
  beginShape();
  vertex(start[0] + n[0], start[1] + n[1]);
  vertex(end[0] + n[0], end[1] + n[1]);
  vertex(end[0] - n[0], end[1] - n[1]);
  vertex(start[0] - n[0], start[1] - n[1]);
  endShape(CLOSE);
}

// The point on the dog's back curve, a cubic bezier [start, handle1, handle2,
// neck], at height y, searching back from the neck end, where the curve
// drops away from the neck. If y is above the neck, the neck itself.
function pointOnBackAtY(curve, y) {
  let at = (t) => {
    let m = 1 - t;
    return [0, 1].map(
      (i) => m * m * m * curve[0][i] + 3 * m * m * t * curve[1][i] + 3 * m * t * t * curve[2][i] + t * t * t * curve[3][i]
    );
  };
  if (y <= curve[3][1]) return curve[3];
  // Step back from the neck until the curve is lower than y, then narrow down
  let hi = 1, lo = 1;
  while (lo > 0 && at(lo)[1] < y) {
    hi = lo;
    lo = Math.max(0, lo - 0.02);
  }
  for (let k = 0; k < 25; k++) {
    let mid = (lo + hi) / 2;
    if (at(mid)[1] < y) hi = mid;
    else lo = mid;
  }
  return at((lo + hi) / 2);
}

// The point on a cubic bezier [start, handle1, handle2, end] at horizontal
// position x, for a curve that runs left to right (like the dog's back)
function pointOnCurveAtX(curve, x) {
  let at = (t) => {
    let m = 1 - t;
    return [0, 1].map(
      (i) => m * m * m * curve[0][i] + 3 * m * m * t * curve[1][i] + 3 * m * t * t * curve[2][i] + t * t * t * curve[3][i]
    );
  };
  let lo = 0, hi = 1;
  for (let k = 0; k < 25; k++) {
    let mid = (lo + hi) / 2;
    if (at(mid)[0] < x) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2);
}

// Rotate point p around centre c by angle (radians)
function rotateAround(p, c, angle) {
  let dx = p[0] - c[0], dy = p[1] - c[1];
  return [
    c[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
    c[1] + dx * Math.sin(angle) + dy * Math.cos(angle),
  ];
}
