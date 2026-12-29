// Every number the game runs on that is not part of one car. The game reads K while it
// runs, and each entry here is a slider in the panel: [label, starting value, min, max].
type Def = readonly [label: string, start: number, min: number, max: number];

export const GROUPS = {
  'World': {
    gravity: ['Gravity', 9.81, 1, 30], timeSpeed: ['Game speed', 1, 0.1, 2], airDensity: ['Air thickness', 1.2, 0, 5],
    curves: ['Curve tightness, road ahead', 1, 0, 2.5], rollingDrag: ['Rolling drag', 0.012, 0, 0.1], sideDrag: ['Sideways air drag', 1.6, 0, 6],
    sunLight: ['Sun brightness', 2.9, 0, 8], skyLight: ['Sky brightness', 1.5, 0, 5], exposure: ['Picture brightness', 1.05, 0.2, 3],
  },
  'Pedals': {
    gasOn: ['Gas press speed', 9, 1, 40], gasOff: ['Gas release speed', 14, 1, 40], brakeOn: ['Brake press speed', 10, 1, 40], brakeOff: ['Brake release speed', 16, 1, 40],
    brakeForce: ['Brake force', 1.25, 0.2, 3], abs: ['Anti-lock limit', 0.96, 0.3, 2], handbrakeForce: ['Handbrake force', 5, 0, 20],
    engineBrake: ['Engine braking', 0.1, 0, 0.6], driveLoss: ['Power reaching wheels', 0.9, 0.2, 1.5], hurtPower: ['Power lost when damaged', 0.8, 0, 1],
  },
  'Gearbox': {
    upBase: ['Upshift point, light gas', 0.62, 0.3, 0.95], upGas: ['Upshift point added by gas', 0.345, 0, 0.5], downBase: ['Downshift point', 0.42, 0.1, 0.6], downBrake: ['Downshift added by brake', 0.2, 0, 0.35],
    kickDown: ['Downshift point, full gas', 0.8, 0.3, 0.9], holdUp: ['Pause after upshift', 0.35, 0, 1.5], holdDown: ['Pause after downshift', 0.22, 0, 1.5], limiterCut: ['Rev limiter cut', 0.045, 0.01, 0.2],
    revFollow: ['Rev response', 55, 5, 100], revShift: ['Rev response in a shift', 24, 2, 60],
  },
  'Steering detail': {
    keyRate: ['Key turn-in speed', 7, 1, 20], keyRateFast: ['Turn-in lost at speed', 1.9, 0, 6], backRate: ['Key return speed', 10.5, 1, 25], backRateFast: ['Return lost at speed', 0.6, 0, 9],
    stickRate: ['Stick speed', 14, 2, 40], smallSteer: ['Small input strength', 0.55, 0.1, 1], fastFrom: ['"High speed" starts (m/s)', 12, 0, 60], fastTo: ['"High speed" is full (m/s)', 70, 20, 120],
    fastGrip: ['Extra grip at speed', 0.08, 0, 1], lockUse: ['Steering range used', 1.06, 0.3, 2], lockUseFast: ['Extra range at speed', 0.04, 0, 1], wheelTurn: ['Front wheel turn speed', 9, 1, 30],
    catchLock: ['Extra lock to catch slides', 0.32, 0, 0.8], pushLock: ['Extra lock to push slides', 0.1, 0, 0.8], bentPull: ['Pull from bent wheels', 0.35, 0, 2],
    alignGain: ['Straighten strength', 2.1, 0, 8], alignMax: ['Straighten limit', 4.2, 0, 15], alignFrom: ['Straighten starts (m/s)', 14, 0, 40], alignFull: ['Straighten full (m/s)', 30, 5, 60], releaseTime: ['Straighten delay', 0.12, 0.01, 1],
  },
  'Stability detail': {
    yawGain: ['Follow steering', 6.5, 0, 20], yawMax: ['Follow steering limit', 3.2, 0, 15], fastSteady: ['Extra stability at speed', 1.1, 0, 5], fastSteadyFrom: ['Extra stability starts (m/s)', 34, 0, 80], fastSteadyTo: ['Extra stability full (m/s)', 62, 10, 120],
    helpFrom: ['Help starts (m/s)', 4, 0, 20], helpFull: ['Help full (m/s)', 12, 1, 40], brakeLoosens: ['Handbrake cuts stability', 0.85, 0, 1],
    aeroFront: ['Downforce on front', 0.45, 0, 1], squash: ['Speed squash', 0.018, 0, 0.08], pitchLook: ['Body pitch', 0.0036, 0, 0.02], rollLook: ['Body lean', 0.0052, 0, 0.025], pitchMax: ['Body pitch limit', 0.09, 0, 0.35], rollMax: ['Body lean limit', 0.14, 0, 0.5],
  },
  'Corner help': {
    bendGrip: ['Extra grip in bends', 0.45, 0, 1.5], bendBite: ['Bite when you lift or brake', 0.12, 0, 0.8], bendSlow: ['Too fast for the bend: slows you (m/s2)', 12, 0, 25], bendEdge: ['Share of grip used before it slows you', 0.7, 0.5, 1.5],
  },
  'Nitro': {
    nosPower: ['Extra power (share)', 0.7, 0, 2], nosTime: ['Bottle lasts (s)', 5, 1, 20], nosFill: ['Fills up in (s)', 25, 2, 90], nosDrift: ['Fills faster in a drift (times)', 3, 1, 10], nosView: ['Wider view (degrees)', 9, 0, 25],
  },
  'Shift drift': {
    shiftAngle: ['Drift angle (rad)', 0.55, 0.1, 1.1], shiftOff: ['Angle left off the gas', 0.55, 0, 1], shiftLoose: ['Tail lets go by', 0.3, 0, 0.7], shiftHelp: ['Holds the angle', 1.5, 0, 4], shiftKeep: ['Keeps your speed', 0.42, 0, 1], shiftFrom: ['Works from (m/s)', 9, 0, 30], shiftBack: ['Straightens over (s)', 0.9, 0.1, 3],
  },
  'Drift detail': {
    slideFrom: ['Slide begins (rad)', 0.1, 0.01, 0.5], slideFull: ['Slide is full (rad)', 0.3, 0.05, 1], driftIdle: ['Drift angle kept off gas', 0.35, 0, 1], driftGain: ['Drift angle hold', 6.5, 0, 20],
    driftDamp: ['Drift calm', 3.4, 0, 15], driftMax: ['Drift help limit', 3.4, 0, 15], driftBrake: ['Handbrake cuts drift help', 0.6, 0, 1], minSide: ['Drive kept while sliding', 0.35, 0, 1],
  },
  'Skids': {
    skidFrom: ['Marks start at slip', 1.05, 0.2, 3], skidDark: ['Mark strength', 0.4, 0, 2], skidMax: ['Darkest mark', 0.6, 0, 1], skidWide: ['Mark width', 0.11, 0.03, 0.5],
    tireSmoke: ['Tire smoke', 0.6, 0, 3], tireSmokeFrom: ['Tire smoke starts at slip', 1.7, 0.5, 5], tireSmokeSize: ['Tire smoke size', 0.55, 0.1, 2.5], tireSmokeLife: ['Tire smoke time', 1.1, 0.2, 4],
    afterSlide: ['Slide after a crash', 0.5, 0, 1], afterTime: ['Slide after a crash, time', 1.1, 0, 4], loseControl: ['Drivers who panic and skid', 0.12, 0, 1], panicSpin: ['Panic skid twist', 4, 0, 6], panicFrom: ['Panic skid needs (m/s)', 18, 0, 45],
    fishtail: ['Fishtail in hard braking', 0.09, 0, 0.5], fishtailSpeed: ['Fishtail speed', 7, 1, 20],
  },
  'Flips': {
    flipAt: ['Hit needed to flip you (m/s)', 19, 4, 60], flipAtNpc: ['Hit needed to flip others (m/s)', 11, 3, 60], flipRoll: ['Roll power', 0.85, 0, 3], flipRollMax: ['Fastest roll', 13, 0, 30], flipLift: ['Launch height', 0.3, 0, 1.5], flipLiftMax: ['Biggest launch (m/s)', 6, 0, 20],
    flipSide: ['Needs an off-centre hit', 0.3, 0, 1], flipNose: ['Nose-over power', 0.1, 0, 1.5], flipTruck: ['Trucks flip', 0.35, 0, 2], flipLoose: ['Help stays off after (s)', 3, 0, 8],
    tripFrom: ['Sideways speed that trips (m/s)', 13, 2, 50], tripGrip: ['Trip strength', 1.1, 0, 4], tripRoll: ['Rolls easier when tripped', 2.2, 1, 5], rollKeep: ['Keep rolling', 0.9, 0, 4], roofGrip: ['Metal on road grip', 0.62, 0, 1.5],
    selfRight: ['Flip back onto wheels (0 off, 1 on)', 0, 0, 1], selfRightWait: ['Wait before flipping back (s)', 1, 0.1, 8], selfRightHop: ['Flip back hop', 4.4, 2, 12],
  },
  'Crash physics': {
    hardHit: ['Closing speed for 3D crash (m/s)', 7.5, 1, 50], twist: ['Spin from off-centre hits', 0.35, 0.05, 1], roll: ['Roll from high hits', 0.4, 0.05, 1], carBounce: ['Car bounciness', 0.04, 0, 1], carGrip: ['Car on car grip', 0.3, 0, 1.5],
    wallBounce: ['Wall bounciness', 0.04, 0, 1], wallGrip: ['Wall grip', 0.3, 0, 1.5], groundBounce: ['Road bounciness', 0.12, 0, 1], crashDrag: ['Drag on crashed cars', 0.02, 0, 2], spinDrag: ['Drag on spin', 0.12, 0, 4], stiff: ['Metal stiffness', 30, 5, 60],
    middle: ['Weight height, cars', 0.4, 0.15, 0.7], middleTruck: ['Weight height, trucks', 0.36, 0.15, 0.7], crashTire: ['Tire grip in crashes', 1.02, 0, 3], crashRear: ['Rear grip in crashes', 0.92, 0.2, 2], crashTravel: ['Spring travel in crashes', 0.1, 0.04, 0.4], crashDamp: ['Spring damping in crashes', 0.7, 0, 2], springMax: ['Spring strength limit', 5, 1.2, 15],
    caster: ['Front wheels self-straighten (rad)', 0.6, 0, 1.2], jamFront: ['Front wheels jam', 0.6, 0, 1.5], jamRear: ['Rear wheels jam', 0.22, 0, 1.5], freeRoll: ['Rolling drag in crashes', 0.02, 0, 0.5], startBrake: ['Braking when hit', 0.3, 0, 1], hitBrake: ['Braking added per hit', 0.05, 0, 0.3],
    foldAt: ['Wall nose folding starts', 8, 1, 60], foldSharp: ['Wall nose folding squareness', 12, 1, 30], wallTwistMax: ['Wall spin limit', 5, 0.5, 30],
  },
  'Bumps you drive through': {
    easyHit: ['Extra speed before cars stop you', 17, 0, 60], easyHitTruck: ['Extra speed before trucks stop you', 7, 0, 60], heavy: ['You count as heavier than cars', 1.2, 0, 10], heavyTruck: ['You count as heavier than trucks', 0.4, 0, 10],
    bumpBounce: ['Bump bounce', 0.18, 0, 1.5], bumpTurn: ['Bump turns you', 0.3, 0, 2], bumpEase: ['Forgiving cuts that by', 0.6, 0, 1], bumpGrip: ['Bump scraping grip', 0.2, 0, 1], wakeAt: ['Bump that knocks a car loose (m/s)', 4.5, 1, 20],
    shove: ['Shove cars aside', 0.22, 0, 2], shoveHard: ['Shove aside in big crashes', 0.16, 0, 2], hitAlign: ['Pull straight after a hit', 7, 0, 25], hitCalm: ['Stop spin after a hit', 5, 0, 25], hitHelpMax: ['Straighten limit after a hit', 7, 0, 30], hitHelpTime: ['Straighten time after a hit', 1.3, 0, 6],
    crashAlign: ['Straighten inside a crash', 7, 0, 25], crashCalm: ['Stop spin inside a crash', 5, 0, 25], crashHelpMax: ['Straighten limit in a crash', 12, 0, 40], level: ['Keep wheels down', 16, 0, 50], levelCalm: ['Stop rolling', 5, 0, 25], levelMax: ['Wheels down limit', 14, 0, 50], othersHelp: ['Same help for other cars', 0.5, 0, 1],
  },
  'Barriers': {
    wallHard: ['Speed into wall for 3D crash (m/s)', 10, 1, 50], wallEasy: ['Forgiving adds (m/s)', 6, 0, 50], wallRub: ['Speed lost rubbing', 5, 0, 40], wallSteer: ['Wall turns you along it', 4, 0, 20], wallCalm: ['Wall calms spin', 2.5, 0, 15], wallPull: ['Wall help strength', 2.5, 0, 10],
    wallSpring: ['Hard touch bounce', 0.22, 0, 1.5], wallSpringSoft: ['Soft touch bounce', 0.05, 0, 1], wallTurn: ['Touch turns you', 0.3, 0, 2], wallTurnHard: ['Hard touch adds', 0.25, 0, 2], wallScrape: ['Scraping grip', 0.28, 0, 1.5], unstick: ['Turn away from wall when stuck', 14, 0, 40],
  },
  'Damage': {
    softHits: ['Small knocks count less', 0.62, 0, 1], softFrom: ['Knocks count more from (m/s)', 6, 0, 40], softFull: ['Knocks count in full from (m/s)', 27, 5, 80], lifeYou: ['Your toughness (m/s)', 21, 3, 100], lifeNpc: ['Other cars toughness (m/s)', 15, 3, 100], lifeEase: ['Forgiving adds toughness', 0.3, 0, 3], hurtCurve: ['Big hits count more', 1.7, 0.5, 4], joltFade: ['Hits add up for', 0.955, 0.5, 0.995], bentWheel: ['Wheels bend per hit', 0.05, 0, 0.5],
    backAge: ['Soonest you get control', 0.45, 0, 3], backEase: ['Forgiving makes it sooner', 0.2, 0, 0.45], backCalm: ['Calm needed for control', 0.3, 0, 2], backCalmEase: ['Forgiving cuts calm needed', 0.15, 0, 0.3], backSlide: ['Biggest slide with control (rad)', 0.6, 0.1, 1.5], backSpin: ['Biggest spin with control', 1.2, 0.1, 6],
    roofDead: ['On the roof is dead after (s)', 1.2, 0.5, 15], limpAt: ['Others limp from damage', 0.3, 0, 1],
  },
  'Traffic': {
    ahead: ['Traffic reaches ahead (m)', 600, 200, 900], behind: ['Traffic reaches behind (m)', 110, 40, 250], slot: ['Gap side by side (m)', 2.4, 0, 4], nose: ['Gap nose to tail (m)', 7, 1, 40], alongside: ['Counts as alongside (m)', 8, 0, 40], wanderNear: ['Wander when alongside', 0.15, 0, 1], crowd: ['Sit closer when dense', 0.55, 0, 0.95],
    rowGap: ['Never block the road within (m)', 20, 5, 60], denseSlow: ['Slower when dense', 0.17, 0, 0.7], laneSlow: ['Slower per lane right (m/s)', 0.9, 0, 6], vans: ['Share of vans', 0.14, 0, 1], paceAll: ['All traffic speed', 1, 0.1, 2],
    comfort: ['Follow acceleration', 1.6, 0.3, 6], comfortBrake: ['Follow braking', 3.2, 0.5, 9], hardestBrake: ['Hardest braking', 8.5, 2, 20], lookWreck: ['Slow down to look at wrecks', 0.8, 0.1, 1], abort: ['Change their mind', 0.07, 0, 1], playerRoom: ['Room left behind you (m)', 14, 0, 60], playerTime: ['Warning before cutting in (s)', 2.2, 0, 8],
    truckMass: ['Truck weight (kg)', 9000, 1000, 30000], boxMass: ['Box truck weight (kg)', 4600, 1000, 20000], carMass: ['Car weight base (kg)', 700, 100, 4000], carMassLong: ['Weight per half metre long', 380, 0, 2000], limpSpeed: ['Limping speed (m/s)', 7, 1, 25],
  },
  'Driver reactions': {
    scareTime: ['Nervous: brake time', 1.1, 0, 5], scareBrake: ['Scared braking', 4.5, 0, 12], nervousDodge: ['Nervous: swerve (m)', 0.55, 0, 2], nervousHonk: ['Nervous: honk chance', 0.35, 0, 1], commuterDodge: ['Commuter: swerve (m)', 0.25, 0, 2], commuterHonk: ['Commuter: honk chance', 0.5, 0, 1],
    distractedDodge: ['Distracted: swerve (m)', 0.7, 0, 2], truckHonk: ['Truck: honk chance', 0.7, 0, 1], chaseTime: ['Speeder: races you for (s)', 9, 0, 60], chaseFaster: ['Speeder: tries to go faster by', 1.5, 0, 20], chaseMax: ['Speeder: top speed (m/s)', 50, 20, 95], dodgeFade: ['Swerve fades', 0.9, 0.1, 5],
    crowdTime: ['Patience when tailgated (s)', 1.2, 0.1, 10], crowdGap: ['Counts as tailgating (m)', 13, 1, 50], randomBrake: ['Distracted: random braking', 0.035, 0, 0.5], honkWait: ['Seconds between honks', 5, 0.2, 30],
    rageMany: ['Road rage: how many (0 off)', 0.35, 0, 1], rageSigns: ['Road rage: share with a devil sign', 0.4, 0, 1], kamikaze: ['Road rage: full speed charge when you stop (0 off, 1 on)', 1, 0, 1], kamikazeRun: ['Road rage: run-up (m)', 62, 25, 200], kamikazePull: ['Road rage: charge power (m/s2)', 11, 3, 15], rageAnger: ['Road rage: how angry (0 off)', 0.5, 0, 1], rageTime: ['Road rage: gives up after (s)', 80, 5, 600], rageTop: ['Road rage: top speed (m/s)', 70, 20, 95],
    rageFar: ['Road rage: loses you after (m)', 240, 60, 250], rageWeak: ['Road rage: how easily they break', 1, 0, 4], rageGlow: ['Road rage: sign brightness', 1, 0, 3], ragePsycho: ['Road rage: share of psychos who ram you', 0.3, 0, 1],
    dumbMany: ['Dumb drivers: how many (0 off)', 0.14, 0, 1], dumbness: ['Dumb drivers: how dumb (0 off)', 0.5, 0, 1], dumbWarn: ['Dumb drivers: hint before they move (s)', 1.3, 0.8, 4],
    sirenFrom: ['Siren: heard from (m)', 150, 20, 190], sirenConfused: ['Siren: share who go the wrong way', 0.14, 0, 1],
    nearGap: ['Near miss within (m)', 1.15, 0.2, 3], nearSpeed: ['Near miss needs (m/s)', 9, 0, 40],
  },
  'Sound of your car': {
    sndExhaust: ['Exhaust', 1, 0, 2.5], sndDeep: ['Deeper (longer pipe)', 1, 0.6, 1.6], sndBright: ['Sharper', 1, 0.4, 2], sndRasp: ['Buzz and rasp', 1, 0, 3], sndRough: ['Uneven beat (brap)', 1, 0, 2.5], volPop: ['Exhaust pops', 1, 0, 2],
    sndIntake: ['Air being sucked in', 1, 0, 3], sndTurbo: ['Turbo whistle', 1, 0, 4], sndBlow: ['Blow-off when you lift', 1, 0, 3], sndMech: ['Gear whine', 1, 0, 4], sndSpace: ['Echo from the street', 1, 0, 2.5],
  },
  'Sounds one by one': {
    sndDrift: ['Drift and wheelspin', 1, 0, 2.5], sndLock: ['Brake skid', 1, 0, 2.5], sndPads: ['Brakes rubbing', 1, 0, 3], sndMoves: ['Gear lever, handbrake, starter', 1, 0, 3], sndLand: ['Landing after a flight', 1, 0, 2],
    sndPart: ['Parts hitting the road', 1, 0, 2.5], sndHurt: ['Damaged engine', 1, 0, 3], sndOther: ['Other cars skidding', 1, 0, 2.5], sndNitro: ['Nitro', 1, 0, 2.5], sndDuck: ['Engine steps back for loud moments', 1, 0, 1.8],
  },
  'Camera detail': {
    camSwingMax: ['Swing limit (rad)', 1.2, 0, 3], camTurn: ['Turn follow', 6.5, 0.5, 25], camTurnFast: ['Turn follow added at speed', 5, 0, 25], camTurnCrash: ['Turn follow in crashes', 2.2, 0, 15], camPush: ['Push and pull amount', 0.062, 0, 0.4], camPushHz: ['Push spring speed', 1.15, 0.2, 6], camPushDamp: ['Push spring calm', 0.72, 0.05, 0.99],
    camLean: ['Side lean', 0.012, 0, 0.08], camTilt: ['Side tilt', 0.0016, 0, 0.02], camLeanHz: ['Lean spring speed', 1.4, 0.2, 6], camLeanDamp: ['Lean spring calm', 0.8, 0.05, 0.99], camSpeedBack: ['Drops back at speed (m)', 0.35, 0, 4], camFovPush: ['View widens on gas', 3.2, 0, 20], camFovSpeed: ['View change speed', 5, 0.5, 20],
    camNudge: ['Near miss shove', 2.4, 0, 12], camNudgeTilt: ['Near miss tilt', 0.42, 0, 3], camNudgeHz: ['Shove spring speed', 2.6, 0.5, 10], camNudgeDamp: ['Shove spring calm', 0.42, 0.05, 0.99], camNudgeMax: ['Shove limit (m)', 0.5, 0, 2], camHit: ['Hit kick', 3.2, 0, 15], camHitSide: ['Hit side shove', 3, 0, 15], camHitTilt: ['Hit tilt', 0.6, 0, 4], camHitHz: ['Kick spring speed', 3.4, 0.5, 10], camHitDamp: ['Kick spring calm', 0.4, 0.05, 0.99],
    shakeFrom: ['Shake starts (m/s)', 38, 0, 90], shakeFull: ['Shake full (m/s)', 95, 10, 130], shakeSide: ['Shake sideways', 0.0011, 0, 0.01], shakeUp: ['Shake up and down', 0.0013, 0, 0.01], camLookAt: ['Look height (m)', 1, 0, 3], camLookFar: ['Look distance (m)', 2.5, 0.5, 15],
    crashUp: ['Rises in crashes', 0.9, 0, 5], crashUpAir: ['Rises when you fly', 0.6, 0, 3], crashBack: ['Backs off in crashes', 1.6, 0, 6], hoodX: ['Hood cam forward (m)', 0.62, -1, 2.5], hoodY: ['Hood cam height (m)', 1.13, 0.5, 2.5], hoodDown: ['Hood cam looks down', 0.035, -0.2, 0.3],
    lookSpeed: ['Trackpad look speed', 1, 0.1, 4], lookBack: ['Trackpad glides back', 5, 0.5, 20],
    slowAt: ['Slow motion needs a hit of (m/s)', 13, 2, 80], slowTime: ['Slow motion time (s)', 0, 0, 5], slowSpeed: ['Slow motion speed', 0.32, 0.05, 1],
  },
  'Effects': {
    sparks: ['Sparks per hit', 1.6, 0, 6], sparkSpread: ['Spark spread', 12, 0, 40], sparkUp: ['Spark height', 6, 0, 25], sparkLife: ['Spark time', 0.45, 0.05, 2], sparkBounce: ['Spark bounce', 0.4, 0, 1], scrapeSparks: ['Scraping sparks', 0.55, 0, 1],
    glassBits: ['Glass bits', 34, 0, 120], wheelDroop: ['Wheels hang in the air', 0.07, 0, 0.2], glassCubes: ['Window cubes', 1, 0, 1], glassCubeSize: ['Window cube size', 1, 0.3, 4], glassCrumble: ['Broken windows drop out', 0.22, 0, 3], glassSag: ['Windshield sag', 1, 0, 3], glassSpread: ['Glass spread', 3.2, 0, 15], glassUp: ['Glass jump', 3, 0, 15], partFling: ['Parts fly apart', 2.5, 0, 15], partUp: ['Parts jump', 3, 0, 20], partBounce: ['Parts bounce', 0.32, 0, 0.9], partSlide: ['Parts stop sliding', 2.6, 0.2, 10],
    smokeRise: ['Smoke rise', 0.9, 0, 5], smokeDrag: ['Smoke slows', 1.5, 0, 6], smokeEvery: ['Engine smoke gap (s)', 0.09, 0.03, 1], smokeAt: ['Engine smokes from damage', 0.55, 0, 1], smokeLife: ['Engine smoke time', 2.6, 0.3, 6],
  },
  'Sound mix': {
    volHit: ['Crash volume', 1, 0, 2], volGlass: ['Glass volume', 1, 0, 2], volHorn: ['Horn volume', 1, 0, 2], volWhoosh: ['Passing whoosh volume', 1, 0, 2], volSqueal: ['Tire squeal volume', 1, 0, 2], squealFrom: ['Squeal starts at slip', 0.82, 0.2, 3],
  },
} as const satisfies Record<string, Record<string, Def>>;

type All = { [G in keyof typeof GROUPS]: { -readonly [P in keyof (typeof GROUPS)[G]]: number } }[keyof typeof GROUPS];
type Merge<U> = (U extends unknown ? (u: U) => void : never) extends (i: infer I) => void ? I : never;
export type Knobs = Merge<All>;

const start: Record<string, number> = {};
for (const g of Object.values(GROUPS)) for (const [k, d] of Object.entries(g)) start[k] = d[1];

/** Live values. */
export const K = start as Knobs;
export const K_START: Readonly<Knobs> = { ...K };
