import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// REMOVED from your original imports: `textureLevel`, `mix`, and `mod` from
// 'three/src/nodes/...' paths. Two reasons:
//   1) None of the three were actually used anywhere in your script.
//   2) More importantly, those are internal TSL/NodeMaterial source paths,
//      not part of the public API. If your dev server ever resolves them
//      differently than expected, an import error crashes the WHOLE module
//      (not just that line) - since nothing else in the file runs until all
//      imports resolve. Safer to just remove unused ones.

const canvas = document.querySelector('canvas.webgl');

// ============================================================================
// WHY THREE SEPARATE SCENES (the main structural change from your original)
// ============================================================================
// Your original file loaded all three characters into ONE shared `scene` and
// toggled `model.visible` to show/hide them. That works fine for "only one
// visible at a time," but can't do two things this project needs:
//
//   1. Each scene needs its OWN camera angle. The cage looks right from one
//      side; the room and park need the camera on the OPPOSITE side (a 180°
//      difference - see the cameraCage / cameraRoom / cameraPark comments
//      below for why). One shared camera can't face two directions at once.
//   2. A smooth crossfade (fading one scene into the next, instead of an
//      instant cut) means rendering each scene to its own offscreen image
//      and blending those two images together - not possible with only one
//      shared scene, since there'd only ever be one image to work with.
//
// So: one THREE.Scene + one THREE.PerspectiveCamera per environment.
// Everything else below (the loader, per-scene lighting, animation mixers)
// follows your original structure and naming as closely as possible.
// ============================================================================
const sceneCage = new THREE.Scene();
const sceneRoom = new THREE.Scene();
const scenePark = new THREE.Scene();

let mixer1; // cage character (same name as your original)
let mixer2; // room character
let mixer3; // park character

// Your original didn't need to know when loading was "done" - it just showed
// the cage immediately. Here, the nav shouldn't be clickable until all three
// scenes are actually ready, so this small counter is the minimal addition
// needed for that.
let scenesLoadedCount = 0;
const TOTAL_SCENES = 3;
function onSceneReady() {
    scenesLoadedCount++;
    if (scenesLoadedCount === TOTAL_SCENES) {
        document.getElementById('loading-screen').classList.add('hidden');
        document.querySelectorAll('.nav-link').forEach((btn) => (btn.disabled = false));
    }
}

const loader = new GLTFLoader(); // one shared loader instance, same as your original

// ============================================================================
// CAGE SCENE
// Lighting matches the values you tuned by hand and confirmed were good:
// AmbientLight at full intensity 1, a DirectionalLight at intensity 3
// positioned at (-2, 5, 1). Cage metalness/roughness (0.7 / 0.3) unchanged.
// ============================================================================
const ambientCage = new THREE.AmbientLight(0xffffff, 1);
const dLightCage = new THREE.DirectionalLight(0xffffff, 3);
dLightCage.castShadow = true;
dLightCage.position.set(-2, 5, 1);
dLightCage.target.position.set(0, 0, 0);
sceneCage.add(ambientCage, dLightCage, dLightCage.target);



loader.load(import.meta.env.BASE_URL + 'oldman_cage.glb',
    function (gltf) {
        const model = gltf.scene;
        model.scale.set(10, 10, 10);

        model.traverse((child) => {
            if (child.name === 'cage') {
                child.material.metalness = 0.7;
                child.material.roughness = 0.3;
                child.receiveShadow = true;
            }
        });

        model.traverse((child) => {
            child.castShadow = true;
        });

        sceneCage.add(model);
        model.position.y = -1;
        mixer1 = new THREE.AnimationMixer(gltf.scene);
        mixer1.clipAction(gltf.animations[0]).play();

        // REMOVED: your original wrapped the model in a `group` and rotated
        // it by Math.PI/12 (15°). Since the camera below is now positioned
        // specifically based on the confirmed red-cube facing direction, an
        // extra manual rotation on top of that would throw the alignment
        // off again. Easy to bring back if you want a slight artistic tilt -
        // just uncomment:
        // const group = new THREE.Group();
        // group.add(model);
        // sceneCage.add(group);
        // group.rotation.y = Math.PI / 12;

        onSceneReady();
    },
    function (xhr) {
        console.log((xhr.loaded / xhr.total) * 100 + '% loaded (cage)');
    },
    function (error) {
        console.error('An error happened loading the cage', error);
    }
);

// ============================================================================
// ROOM SCENE
// Lighting matches your original d1Light approach (a directional light at
// y=1), increased by 10% as requested in an earlier round.
// ============================================================================
const ambientRoom = new THREE.AmbientLight(0xffffff, .7); // +10% from the 0.3 we'd settled on
const d1Light = new THREE.DirectionalLight(0xffffff, 3); // your original was intensity 1 - this is +10%
d1Light.position.y = 1;
d1Light.castShadow = true;
sceneRoom.add(ambientRoom, d1Light);



loader.load(import.meta.env.BASE_URL + 'the_room.glb',
    
    function (gltf) {
        const model = gltf.scene;
        model.scale.set(10, 10, 10);

        model.traverse((child) => {
            if (child.isMesh) {
                if (child.name.includes('Mesh')) {
                    child.receiveShadow = true;
                }
                if (child.name.includes('Mesh001')) {
                    child.castShadow = true;
                }
            }

        });

        sceneRoom.add(model);
        model.position.y = -1.5;
        mixer2 = new THREE.AnimationMixer(gltf.scene);
        mixer2.clipAction(gltf.animations[0]).play();

        onSceneReady();
    },
    function (xhr) {
        console.log((xhr.loaded / xhr.total) * 100 + '% loaded (room)');
    },
    function (error) {
        console.error('An error happened loading the room', error);
    }
);

// ============================================================================
// PARK SCENE
// Your original had this scene's own lighting fully commented out - in the
// old single-shared-scene setup, it was still catching light from the
// top-level `ambients`/`dLight` you declared once for the whole file. Now
// that each scene is separate, park needs its own light or it would render
// pitch black. Given it the same base pattern as the other two scenes
// (also +10%, matching the earlier request) rather than leaving it unlit.
// ============================================================================
const ambientPark = new THREE.AmbientLight(0xffffff, 1);
const dLightPark = new THREE.DirectionalLight(0xffffff, 3); // +10% from the 1.6 default key intensity
dLightPark.castShadow = true;
scenePark.add(ambientPark, dLightPark, dLightPark.target);



loader.load(
    import.meta.env.BASE_URL + 'newPark.glb',
    function (gltf) {
        const model2 = gltf.scene;
        model2.scale.set(10, 10, 10);

        model2.traverse((child) => {
            if (child.isMesh) {
                if (child.name.includes('Mesh009')) {
                    child.receiveShadow = true;
                }
                if (child.name.includes('Mesh')) {
                    child.castShadow = true;
                }
            }
        });

        scenePark.add(model2);
        model2.position.y = -1;
        mixer3 = new THREE.AnimationMixer(gltf.scene);
        mixer3.clipAction(gltf.animations[0]).play();

        onSceneReady();
    },
    function (xhr) {
        console.log((xhr.loaded / xhr.total) * 100 + '% loaded (park)');
    },
    function (error) {
        console.error('An error happened loading the park', error);
    }
);

// ============================================================================
// RED REFERENCE CUBE
// ============================================================================
// This is the cube you originally added to help work out which direction
// the characters should face. We already used its real position (measured
// in the room file, walking its full parent-transform chain) to confirm the
// facing convention: the character faces -Z, and the cube sits just
// slightly in front of him on that axis. That's now baked directly into the
// camera positions below, so the cube isn't doing anything functional
// anymore - it's safe to delete this whole block whenever you're ready.
// Left in (added only to the room scene, where it originally lived) so you
// can still eyeball it against the character's facing direction yourself if
// you want to double-check before deleting it.
// const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
// cube.position.z = 2.8;
// sceneRoom.add(cube);

// ============================================================================
// CAMERAS - one per scene, facing the direction confirmed by the red cube
// ============================================================================
// The cube sits on the -Z side of the character, so -Z is "the front" for
// this rig - the cage's camera sits on that same -Z side, looking back
// toward +Z, so we see his front.
//
// The room and park scenes need the OPPOSITE side (+Z) - confirmed visually
// last round ("the other two need a 180 degree rotation"). That's not a bug
// in this convention, just means those two scenes' characters were exported
// facing the other way around relative to their own scene's origin.
const aspect = window.innerWidth / window.innerHeight;

const cameraCage = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
cameraCage.position.set(0, 1, -3); // -Z side = confirmed front for the cage
cameraCage.lookAt(0, 0.5, 0);
sceneCage.add(cameraCage);

const cameraRoom = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
cameraRoom.position.set(0, 1, 3); // +Z side = the 180° flip, confirmed correct
cameraRoom.lookAt(0, 0.5, 0);
sceneRoom.add(cameraRoom);

const cameraPark = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
cameraPark.position.set(0, 1.5, 4); // +Z side, pulled back a bit further - the park scene is much larger
cameraPark.lookAt(0, 0.5, 0);
scenePark.add(cameraPark);

// Small lookup tables used by the transition system and resize handler below,
// so we can loop over "all three" instead of repeating the same code 3x.
const scenesByKey = { cage: sceneCage, room: sceneRoom, park: scenePark };
const camerasByKey = { cage: cameraCage, room: cameraRoom, park: cameraPark };

// ============================================================================
// RENDERER
// ============================================================================
// Fixed a small typo from your original: `new THREE.WebGLRenderer({canvas,
// canvas})` had a duplicate key in the object (valid JS, but clearly meant
// to just be `{ canvas }`). Also added antialias:true and a capped pixel
// ratio - your original didn't set either, and without antialiasing, the
// thin cage bars especially can look jagged.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
// Your original never called renderer.setSize() before the first render, so
// the canvas would start at the wrong size until the first browser resize
// event fired. Calling it once here up front fixes that.
renderer.setSize(window.innerWidth, window.innerHeight);

// ============================================================================
// RESIZE - now needs to update all three cameras (and the transition's
// render targets, further below) instead of your original's one camera.
// ============================================================================
window.addEventListener('resize', handleResize);
function handleResize() {
    const newAspect = window.innerWidth / window.innerHeight;
    for (const key in camerasByKey) {
        camerasByKey[key].aspect = newAspect;
        camerasByKey[key].updateProjectionMatrix();
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
    const pixelRatio = renderer.getPixelRatio();
    transitionRenderTargetA.setSize(window.innerWidth * pixelRatio, window.innerHeight * pixelRatio);
    transitionRenderTargetB.setSize(window.innerWidth * pixelRatio, window.innerHeight * pixelRatio);
}

// ============================================================================
// CONTROLS
// ============================================================================
// One OrbitControls instance, re-pointed at whichever camera is active on
// each scene switch. Kept to a narrow rotation swing so you can look around
// a little without ever spinning around to the character's back - which
// would undo the whole point of the facing-direction fix above.
const controls = new OrbitControls(cameraCage, canvas);
controls.enableDamping = true;
controls.enablePan = false;

function setupControlsFor(sceneKey) {
    controls.object = camerasByKey[sceneKey];
    controls.target.set(0, 0.5, 0);

    const camera = camerasByKey[sceneKey];
    const currentAzimuth = Math.atan2(camera.position.x, camera.position.z);
    const azimuthSwing = THREE.MathUtils.degToRad(35);
    controls.minAzimuthAngle = currentAzimuth - azimuthSwing;
    controls.maxAzimuthAngle = currentAzimuth + azimuthSwing;
    controls.minDistance = 2;
    controls.maxDistance = 8;
    controls.update();
}
setupControlsFor('cage');

// ============================================================================
// CROSSFADE TRANSITION (new - this is the "nice interface ui" transition
// you asked for; everything above this point is close to your original
// structure, this part is genuinely new technique)
// ============================================================================
// Plain-terms explanation: to fade smoothly from one 3D scene into another
// (rather than an instant cut), we render EACH scene into its own offscreen
// "photograph" (a WebGLRenderTarget), then draw both photographs on top of
// each other on a flat rectangle that fills the screen, blending between
// them with a small custom shader. As the blend amount goes from 0 to 1 over
// about a second, one scene visibly dissolves into the next - and because
// both scenes are still being rendered live (not frozen images), the
// characters keep animating right through the transition.
// ============================================================================
const transitionRenderTargetA = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight);
const transitionRenderTargetB = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight);

const blendMaterial = new THREE.ShaderMaterial({
    uniforms: {
        texFrom: { value: transitionRenderTargetA.texture },
        texTo: { value: transitionRenderTargetB.texture },
        uMix: { value: 0 },
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D texFrom;
        uniform sampler2D texTo;
        uniform float uMix;
        varying vec2 vUv;
        void main() {
            vec4 fromColor = texture2D(texFrom, vUv);
            vec4 toColor = texture2D(texTo, vUv);
            gl_FragColor = mix(fromColor, toColor, uMix);
        }
    `,
});
const blendScene = new THREE.Scene();
const blendCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
blendScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendMaterial));

let activeSceneKey = 'cage';
let isTransitioning = false;
let transitionProgress = 0;
const TRANSITION_DURATION = 1.1; // seconds
let transitionFromKey = null;
let transitionToKey = null;

function startTransition(toKey) {
    if (toKey === activeSceneKey || isTransitioning) return;

    transitionFromKey = activeSceneKey;
    transitionToKey = toKey;
    transitionProgress = 0;
    isTransitioning = true;
    activeSceneKey = toKey;

    setupControlsFor(toKey);
    updateSoundButtonForScene(toKey);
    document.querySelectorAll('.nav-link').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.scene === toKey);
    });
}

// ============================================================================
// NAV WIRING - the three buttons added in index.html
// ============================================================================
document.querySelectorAll('.nav-link').forEach((button) => {
    button.addEventListener('click', () => startTransition(button.dataset.scene));
});

// ============================================================================
// SCENE AMBIENCE - a short, seamlessly-looped audio clip per scene, ON by
// default, toggled off/on with the speaker button added in index.html.
// ============================================================================
// Each clip was created from your original recordings using ffmpeg: trimmed
// down to a short window, then the tail was faded out while the head faded
// back in on top of it (so the two overlap and blend into one smooth "seam"
// instead of the clip abruptly jumping back to its start every time it
// loops). Expected files, sitting alongside your .glb files:
//   cage_loop.mp3  (~8.5s, made from the full original 10s clip)
//   room_loop.mp3  (~16s, matches the park clip's length per your request -
//                    taken from the middle of vjgalaxy-salsa-intro-03-522527.mp3)
//   park_loop.mp3  (~16s, an excerpt from the original 2-minute track)
// If you rename any of them, just update the matching line below.
const sceneAudio = {
    cage: new Audio(import.meta.env.BASE_URL + 'cage_loop.mp3'),
    room: new Audio(import.meta.env.BASE_URL + 'room_loop.mp3'),
    park: new Audio(import.meta.env.BASE_URL + 'park_loop.mp3'),
};
for (const key in sceneAudio) {
    sceneAudio[key].loop = true;
    sceneAudio[key].volume = 0.6;
}

const soundToggleButton = document.getElementById('music-toggle');

// CHANGED: sound now defaults to ON (soundEnabled = true), instead of every
// scene switch forcing it back off. This flag tracks what the PERSON wants
// (on or off) - independent of whether a given browser actually allowed a
// particular play() call to go through - so their preference carries across
// scene switches until they click the button themselves.
let soundEnabled = true;

// The button's visual state (the "playing" class, aria-pressed) is kept in
// sync with the ACTUAL audio element via these 'play'/'pause' event
// listeners, rather than by manually toggling classes at every call site
// that might start/stop audio. This is more robust: no matter WHY an audio
// element started or stopped (a click, a scene switch, or the browser
// silently blocking an autoplay attempt), the button always ends up
// reflecting what's really happening, instead of what we assumed would
// happen.
function syncSoundButtonUI() {
    const isPlaying = !sceneAudio[activeSceneKey].paused;
    soundToggleButton.classList.toggle('playing', isPlaying);
    soundToggleButton.setAttribute('aria-pressed', String(isPlaying));
}
for (const key in sceneAudio) {
    sceneAudio[key].addEventListener('play', syncSoundButtonUI);
    sceneAudio[key].addEventListener('pause', syncSoundButtonUI);
}

soundToggleButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    const audio = sceneAudio[activeSceneKey];
    if (soundEnabled) {
        // .play() returns a Promise that can reject (e.g. if the browser
        // blocks it, or the file is missing/still loading) - catching it
        // avoids an unhandled-promise-rejection warning in the console.
        audio.play().catch((error) => console.warn(`Could not play the ${activeSceneKey} scene's audio - check the file exists.`, error));
    } else {
        audio.pause();
    }
});

// Stops every OTHER scene's audio (only one plays at a time) and starts the
// NEW scene's audio automatically IF sound is currently enabled - clicking
// a nav link is a direct user action, so browsers allow a play() call
// triggered from inside that click's handler (this is what makes "on by
// default when clicking the links" actually work, rather than being
// silently blocked the way a play() call with no click behind it would be).
// Called from startTransition() below on every scene switch.
function updateSoundButtonForScene(sceneKey) {
    for (const key in sceneAudio) {
        if (key !== sceneKey) sceneAudio[key].pause();
    }
    soundToggleButton.title = `Toggle ${sceneKey} sound`;

    if (soundEnabled) {
        sceneAudio[sceneKey].play().catch((error) => console.warn(`Could not play the ${sceneKey} scene's audio - check the file exists.`, error));
    } else {
        sceneAudio[sceneKey].pause();
    }
}
// Attempt to start the cage's audio right away on page load too. NOTE: this
// one will most likely be silently BLOCKED by the browser - true page-load
// autoplay (with no click/tap having happened yet at all) is what browser
// autoplay policies specifically exist to prevent, regardless of our own
// soundEnabled flag. That's expected and fine: soundEnabled stays true
// either way, and the very first scene switch (a real click) will
// successfully start the audio at that point instead. This has to happen
// here rather than up near `setupControlsFor('cage')` earlier in the file -
// sceneAudio/soundToggleButton are declared with `const` further up but
// not yet *initialized* at that point in the script's top-to-bottom
// execution, so calling this any earlier would throw a
// "Cannot access before initialization" error.
updateSoundButtonForScene('cage');


// ============================================================================
// ANIMATE
// ============================================================================
const clock = new THREE.Clock();

const animate = () => {
    const delta = clock.getDelta();

    if (mixer1) mixer1.update(delta);
    if (mixer2) mixer2.update(delta);
    if (mixer3) mixer3.update(delta);

    // Your original wrote `controls.update;` - missing the parentheses,
    // which meant it was a property reference, not a function CALL, so it
    // never actually ran. Also moved `controls.enableDamping = true` out of
    // this loop (it was being re-set every single frame, which is harmless
    // but pointless - it only needs to be set once, done above near the
    // OrbitControls setup instead).
    controls.update();

    if (isTransitioning) {
        transitionProgress += delta / TRANSITION_DURATION;
        if (transitionProgress >= 1) {
            transitionProgress = 1;
            isTransitioning = false;
        }

        renderer.setRenderTarget(transitionRenderTargetA);
        renderer.render(scenesByKey[transitionFromKey], camerasByKey[transitionFromKey]);

        renderer.setRenderTarget(transitionRenderTargetB);
        renderer.render(scenesByKey[transitionToKey], camerasByKey[transitionToKey]);

        renderer.setRenderTarget(null);
        blendMaterial.uniforms.uMix.value = transitionProgress;
        renderer.render(blendScene, blendCamera);
    } else {
        renderer.render(scenesByKey[activeSceneKey], camerasByKey[activeSceneKey]);
    }

    requestAnimationFrame(animate);
};
animate();

// REMOVED: your original also created a THREE.DirectionalLightHelper
// (`lighthelper`) and called `.update()` on it every frame - but it was
// never actually added to any scene with `scene.add()`, so it wasn't doing
// anything besides using a little CPU time each frame. Removed as dead code.
