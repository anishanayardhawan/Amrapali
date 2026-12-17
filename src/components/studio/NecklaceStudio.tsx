import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  COMPANION_IMAGE_PIECES,
  GOLD_FINISH_PRESETS,
  HERO_STUDIO_PIECE,
} from '../../data/studioPieces';
import { applyExplodedAnatomy, applyGoldFinishToModel } from '../../three/goldMaterials';
import { loadStudioPieceModel, type LoadedStudioModel } from '../../three/modelLoader';
import { createVelvetPlinth } from '../../three/velvetPlinth';
import type {
  GoldFinishId,
  LayerAnatomyCounts,
  ModelSourceMode,
  StudioCallout,
  StudioPiece,
} from '../../types/studio';

interface NecklaceStudioProps {
  selectedPieceId?: string;
  onSelectPiece?: (pieceId: string) => void;
  selectedFinish?: GoldFinishId;
  onFinishChange?: (finish: GoldFinishId) => void;
  extraPieces?: StudioPiece[];
  onOpenCatalogueProduct?: (catalogueProductId: string) => void;
}

interface CameraTransition {
  active: boolean;
  targetPos: THREE.Vector3;
  targetLookAt: THREE.Vector3;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0.22, 1.32, 2.72);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0.58, 0);

export function NecklaceStudio({
  selectedPieceId,
  onSelectPiece,
  selectedFinish,
  onFinishChange,
  extraPieces = [],
  onOpenCatalogueProduct,
}: NecklaceStudioProps) {
  // Only the Hero piece (plus any .glb files discovered in public/models/) renders in 3D
  const studioPieces = useMemo(
    () => [HERO_STUDIO_PIECE, ...extraPieces],
    [extraPieces],
  );

  const [internalPieceId, setInternalPieceId] = useState<string>(HERO_STUDIO_PIECE.id);
  const activePieceId = selectedPieceId ?? internalPieceId;

  const activePiece = useMemo(
    () => studioPieces.find((p) => p.id === activePieceId) ?? HERO_STUDIO_PIECE,
    [studioPieces, activePieceId],
  );

  const [internalFinish, setInternalFinish] = useState<GoldFinishId>('antique');
  const goldFinish = selectedFinish ?? internalFinish;

  const setGoldFinish = useCallback(
    (finish: GoldFinishId) => {
      setInternalFinish(finish);
      onFinishChange?.(finish);
    },
    [onFinishChange],
  );

  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [activeCalloutId, setActiveCalloutId] = useState<StudioCallout['id'] | null>(null);
  const [showCalloutPins, setShowCalloutPins] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [isLoadingModel, setIsLoadingModel] = useState<boolean>(true);
  const [sourceMode, setSourceMode] = useState<ModelSourceMode>('procedural-fallback');
  const [anatomyCounts, setAnatomyCounts] = useState<LayerAnatomyCounts>({
    chassis: 0,
    setting: 0,
    gemstone: 0,
    pearl: 0,
    enamel: 0,
  });
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [studioEpoch, setStudioEpoch] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const loadedModelRef = useRef<LoadedStudioModel | null>(null);
  const goldFinishRef = useRef<GoldFinishId>(goldFinish);
  const explodeAmountRef = useRef<number>(explodeAmount);
  const activePieceRef = useRef<StudioPiece>(activePiece);
  const showPinsRef = useRef<boolean>(showCalloutPins);
  const pinElementsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const cameraTransitionRef = useRef<CameraTransition>({
    active: false,
    targetPos: DEFAULT_CAMERA_POS.clone(),
    targetLookAt: DEFAULT_CAMERA_TARGET.clone(),
  });

  goldFinishRef.current = goldFinish;
  explodeAmountRef.current = explodeAmount;
  activePieceRef.current = activePiece;
  showPinsRef.current = showCalloutPins;

  const handlePieceChange = useCallback(
    (pieceId: string) => {
      setInternalPieceId(pieceId);
      onSelectPiece?.(pieceId);
      setActiveCalloutId(null);
      setExplodeAmount(0);
      cameraTransitionRef.current = {
        active: true,
        targetPos: DEFAULT_CAMERA_POS.clone(),
        targetLookAt: DEFAULT_CAMERA_TARGET.clone(),
      };
    },
    [onSelectPiece],
  );

  const focusCallout = useCallback((callout: StudioCallout) => {
    setActiveCalloutId(callout.id);
    cameraTransitionRef.current = {
      active: true,
      targetPos: new THREE.Vector3(...callout.cameraPosition),
      targetLookAt: new THREE.Vector3(...callout.cameraTarget),
    };
  }, []);

  const resetCameraView = useCallback(() => {
    setActiveCalloutId(null);
    cameraTransitionRef.current = {
      active: true,
      targetPos: DEFAULT_CAMERA_POS.clone(),
      targetLookAt: DEFAULT_CAMERA_TARGET.clone(),
    };
  }, []);

  // Keyboard shortcut 'H' to toggle bottom control dock
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === 'h' || event.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize Three.js WebGL scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1B050B');
    sceneRef.current = scene;

    // RoomEnvironment IBL reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 1.1;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.copy(DEFAULT_CAMERA_TARGET);
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#FFF5E4', '#2A0812', 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3DA', 2.25);
    keyLight.position.set(2.8, 4.2, 3.1);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#F5DEC8', 0.92);
    fillLight.position.set(-3.4, 2.1, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FFD99E', 1.6);
    rimLight.position.set(-0.6, 2.8, -3.5);
    scene.add(rimLight);

    // Grounded Burgundy Velvet Plinth
    const plinth = createVelvetPlinth();
    scene.add(plinth);

    // WebGL Context Loss & Restoration Recovery
    const canvas = renderer.domElement;
    let rafId = 0;
    let isContextLost = false;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      isContextLost = true;
      setContextLost(true);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleContextRestored = () => {
      isContextLost = false;
      setContextLost(false);
      setStudioEpoch((prev) => prev + 1);
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 320);
      const h = Math.max(entry.contentRect.height, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      if (isContextLost) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      const transition = cameraTransitionRef.current;

      if (transition.active) {
        const lerpAlpha = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(transition.targetPos, lerpAlpha);
        controls.target.lerp(transition.targetLookAt, lerpAlpha);

        if (
          camera.position.distanceTo(transition.targetPos) < 0.012 &&
          controls.target.distanceTo(transition.targetLookAt) < 0.012
        ) {
          camera.position.copy(transition.targetPos);
          controls.target.copy(transition.targetLookAt);
          transition.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (showPinsRef.current) {
        const canvasWidth = renderer.domElement.clientWidth;
        const canvasHeight = renderer.domElement.clientHeight;
        const explode = explodeAmountRef.current;

        for (const callout of activePieceRef.current.callouts) {
          const btn = pinElementsRef.current[callout.id];
          if (!btn) continue;

          projVec.set(callout.anchor[0], callout.anchor[1], callout.anchor[2]);
          if (callout.layerRole === 'gemstone') projVec.y += explode * 0.42;
          if (callout.layerRole === 'setting') projVec.y += explode * 0.22;
          if (callout.layerRole === 'pearl') projVec.y -= explode * 0.24;
          if (callout.layerRole === 'enamel') projVec.z -= explode * 0.22;

          projVec.project(camera);

          const isVisible = projVec.z >= -1 && projVec.z <= 1;
          if (!isVisible) {
            btn.style.opacity = '0';
            btn.style.pointerEvents = 'none';
            continue;
          }

          const x = (projVec.x * 0.5 + 0.5) * canvasWidth;
          const y = (-projVec.y * 0.5 + 0.5) * canvasHeight;
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
          btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }
    };

    animate();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      if (loadedModelRef.current) {
        scene.remove(loadedModelRef.current.group);
        loadedModelRef.current.dispose();
        loadedModelRef.current = null;
      }
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [studioEpoch]);

  // Load Hero .glb (or procedural PBR fallback)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const controller = new AbortController();
    setIsLoadingModel(true);

    if (loadedModelRef.current) {
      scene.remove(loadedModelRef.current.group);
      loadedModelRef.current.dispose();
      loadedModelRef.current = null;
    }

    loadStudioPieceModel(activePiece, goldFinishRef.current, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) {
          loaded.dispose();
          return;
        }
        loadedModelRef.current = loaded;
        scene.add(loaded.group);
        applyExplodedAnatomy(loaded.group, explodeAmountRef.current);
        setSourceMode(loaded.sourceMode);
        setAnatomyCounts(loaded.anatomyCounts);
        setIsLoadingModel(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsLoadingModel(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [activePiece, studioEpoch]);

  useEffect(() => {
    if (!loadedModelRef.current) return;
    applyGoldFinishToModel(loadedModelRef.current.group, goldFinish);
  }, [goldFinish]);

  useEffect(() => {
    if (!loadedModelRef.current) return;
    applyExplodedAnatomy(loadedModelRef.current.group, explodeAmount);
  }, [explodeAmount]);

  const activeCallout = useMemo(
    () => activePiece.callouts.find((c) => c.id === activeCalloutId) ?? null,
    [activePiece, activeCalloutId],
  );

  const finishPreset = GOLD_FINISH_PRESETS[goldFinish];

  return (
    <div className="space-y-8">
      <div className="border border-[#D4A64A]/30 bg-[#1B050B]">
        {/* Studio Top Bar */}
        <div className="border-b border-[#D4A64A]/20 px-5 py-4 flex flex-wrap items-center justify-between gap-4 bg-[#2B0912]">
          <div>
            <div className="flex items-center gap-3 text-[11px] tracking-[0.18em] uppercase text-[#D4A64A] font-semibold">
              <span>3D Hero Inspection Studio</span>
              <span className="text-[#FAF5EE]/30">/</span>
              <span className="font-mono-tabular text-[#DECDB8]">
                {sourceMode === 'glb' ? 'GLB Asset Loaded' : 'Hero PBR Studio'}
              </span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#FAF5EE] mt-0.5">
              {activePiece.name}
            </h3>
          </div>

          {studioPieces.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              {studioPieces.map((piece) => {
                const selected = piece.id === activePiece.id;
                return (
                  <button
                    key={piece.id}
                    type="button"
                    onClick={() => handlePieceChange(piece.id)}
                    className={`px-3.5 py-2 text-xs tracking-[0.12em] uppercase border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-semibold'
                        : 'bg-[#1B050B] text-[#DECDB8] border-[#D4A64A]/30 hover:border-[#D4A64A]'
                    }`}
                  >
                    {piece.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="font-mono-tabular text-xs text-[#DECDB8] border border-[#D4A64A]/30 px-3 py-1.5 bg-[#1B050B]">
              {activePiece.goldPurity} · {activePiece.goldWeightGrams.toFixed(1)} g
            </span>
          )}
        </div>

        {/* Main Viewport + Callout Rail */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* WebGL Canvas Column */}
          <div className="lg:col-span-8 relative bg-[#1B050B] border-b lg:border-b-0 lg:border-r border-[#D4A64A]/20">
            <div
              ref={containerRef}
              className="w-full h-[460px] sm:h-[550px] relative select-none cursor-grab active:cursor-grabbing"
              aria-label={`Interactive 3D inspection viewport for ${activePiece.name}`}
            />

            {/* Projected 01-04 Callout Pins (solid editorial surfaces, zero backdrop-blur) */}
            {showCalloutPins && !contextLost && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {activePiece.callouts.map((callout) => {
                  const isSelected = activeCalloutId === callout.id;
                  return (
                    <button
                      key={callout.id}
                      ref={(el) => {
                        pinElementsRef.current[callout.id] = el;
                      }}
                      type="button"
                      onClick={() => focusCallout(callout)}
                      title={`${callout.id} — ${callout.title}`}
                      className={`absolute top-0 left-0 w-7 h-7 flex items-center justify-center font-mono-tabular text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#D4A64A] text-[#1B050B] border-[#FAF5EE]'
                          : 'bg-[#2B0912] text-[#FAF5EE] border-[#D4A64A] hover:bg-[#14452F]'
                      }`}
                      style={{ opacity: 0 }}
                    >
                      {callout.id}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Top-Left Telemetry Strip (solid background, no backdrop-blur) */}
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2 pointer-events-none">
              <div className="bg-[#2B0912] border border-[#D4A64A]/35 px-3 py-1.5 text-[11px] text-[#DECDB8]">
                Drag to rotate · Scroll to zoom
              </div>
            </div>

            {/* Top-Right Viewport Quick Actions */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCalloutPins((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase border cursor-pointer transition-colors ${
                  showCalloutPins
                    ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-semibold'
                    : 'bg-[#2B0912] text-[#FAF5EE] border-[#D4A64A]/35'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pins</span>
              </button>
              <button
                type="button"
                onClick={resetCameraView}
                className="inline-flex items-center gap-1.5 bg-[#2B0912] text-[#FAF5EE] border border-[#D4A64A]/35 px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase hover:border-[#D4A64A] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {isLoadingModel && !contextLost && (
              <div className="absolute inset-0 bg-[#1B050B] flex flex-col items-center justify-center gap-2 text-xs tracking-[0.16em] uppercase text-[#DECDB8]">
                <span>Calibrating 3D Studio</span>
                <span className="font-mono-tabular text-[11px] text-[#D4A64A]">
                  {activePiece.glbPath}
                </span>
              </div>
            )}

            {contextLost && (
              <div className="absolute inset-0 bg-[#1B050B] text-[#FAF5EE] flex flex-col items-center justify-center p-8 text-center gap-4">
                <AlertTriangle className="w-8 h-8 text-[#D4A64A]" />
                <div className="space-y-1.5 max-w-md">
                  <p className="font-display text-2xl">WebGL Studio Context Interrupted</p>
                  <p className="text-xs text-[#DECDB8] leading-relaxed">
                    Restore the WebGL context to reload the 3D hero piece.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setContextLost(false);
                    setStudioEpoch((prev) => prev + 1);
                  }}
                  className="inline-flex items-center gap-2 bg-[#D4A64A] text-[#1B050B] px-5 py-2.5 text-xs tracking-[0.16em] uppercase font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restore 3D Studio</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Side Inspection Rail: 01-04 Callouts */}
          <div className="lg:col-span-4 bg-[#2B0912] flex flex-col justify-between">
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#D4A64A]/20 pb-3">
                <span className="text-[11px] tracking-[0.18em] uppercase font-semibold text-[#D4A64A]">
                  Hero Craft Callouts 01–04
                </span>
                <span className="font-mono-tabular text-[11px] text-[#B59E8C]">
                  {activePiece.collection}
                </span>
              </div>

              <div className="space-y-2.5">
                {activePiece.callouts.map((callout) => {
                  const isSelected = activeCalloutId === callout.id;
                  return (
                    <button
                      key={callout.id}
                      type="button"
                      onClick={() => focusCallout(callout)}
                      className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#D4A64A] bg-[#3B0E1A]'
                          : 'border-[#D4A64A]/20 bg-[#1B050B] hover:border-[#D4A64A]/60'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono-tabular text-xs font-semibold text-[#D4A64A]">
                            {callout.id}
                          </span>
                          <span className="font-display text-lg font-medium text-[#FAF5EE]">
                            {callout.title}
                          </span>
                        </div>
                        <span className="text-[10px] tracking-[0.14em] uppercase text-[#B59E8C]">
                          {callout.layerRole}
                        </span>
                      </div>
                      <p className="text-xs text-[#DECDB8] mt-1 leading-relaxed">
                        {isSelected ? callout.detail : callout.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {activeCallout && (
                <div className="border-t border-[#D4A64A]/20 pt-3 text-xs text-[#DECDB8] space-y-1">
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#D4A64A] font-semibold">
                    Focused · {activeCallout.id}
                  </p>
                  <p className="leading-relaxed">{activeCallout.detail}</p>
                </div>
              )}
            </div>

            {/* Layer Anatomy Mesh Summary */}
            <div className="border-t border-[#D4A64A]/20 bg-[#1B050B] px-6 py-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] tracking-[0.16em] uppercase text-[#DECDB8]">
                <span>Detected 3D Layers</span>
                <span className="font-mono-tabular text-[#D4A64A]">DRACO: /draco/</span>
              </div>
              <div className="grid grid-cols-5 gap-2 text-center font-mono-tabular text-[11px]">
                <div className="border border-[#D4A64A]/20 bg-[#2B0912] py-1.5">
                  <div className="font-semibold text-[#FAF5EE]">{anatomyCounts.chassis}</div>
                  <div className="text-[10px] text-[#B59E8C]">Chassis</div>
                </div>
                <div className="border border-[#D4A64A]/20 bg-[#2B0912] py-1.5">
                  <div className="font-semibold text-[#FAF5EE]">{anatomyCounts.setting}</div>
                  <div className="text-[10px] text-[#B59E8C]">Setting</div>
                </div>
                <div className="border border-[#D4A64A]/20 bg-[#2B0912] py-1.5">
                  <div className="font-semibold text-[#FAF5EE]">{anatomyCounts.gemstone}</div>
                  <div className="text-[10px] text-[#B59E8C]">Gems</div>
                </div>
                <div className="border border-[#D4A64A]/20 bg-[#2B0912] py-1.5">
                  <div className="font-semibold text-[#FAF5EE]">{anatomyCounts.enamel}</div>
                  <div className="text-[10px] text-[#B59E8C]">Enamel</div>
                </div>
                <div className="border border-[#D4A64A]/20 bg-[#2B0912] py-1.5">
                  <div className="font-semibold text-[#FAF5EE]">{anatomyCounts.pearl}</div>
                  <div className="text-[10px] text-[#B59E8C]">Pearls</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Bottom Control Dock (Shortcut: H) */}
        <div className="border-t border-[#D4A64A]/25 bg-[#1B050B] text-[#FAF5EE]">
          <div className="px-5 py-2.5 flex items-center justify-between border-b border-[#D4A64A]/15">
            <div className="flex items-center gap-3 text-xs">
              <span className="tracking-[0.18em] uppercase text-[#D4A64A] font-semibold">
                Hero 3D Controls
              </span>
              <span className="text-[#DECDB8]/80 hidden sm:inline">
                {finishPreset.label} · Anatomy {Math.round(explodeAmount * 100)}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[#DECDB8] hover:text-[#D4A64A] cursor-pointer"
            >
              <span className="font-mono-tabular text-[10px] border border-[#D4A64A]/40 px-1.5 py-0.5">
                H
              </span>
              <span>{dockCollapsed ? 'Expand' : 'Collapse'}</span>
              {dockCollapsed ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {!dockCollapsed && (
            <div className="px-5 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between text-[11px] tracking-[0.16em] uppercase text-[#DECDB8]">
                  <span>22K Gold Finish</span>
                  <span className="text-[#D4A64A]">{finishPreset.shortLabel}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['antique', 'bright', 'geru'] as GoldFinishId[]).map((finishId) => {
                    const preset = GOLD_FINISH_PRESETS[finishId];
                    const active = goldFinish === finishId;
                    return (
                      <button
                        key={finishId}
                        type="button"
                        onClick={() => setGoldFinish(finishId)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4A64A] bg-[#3B0E1A] text-[#FAF5EE]'
                            : 'border-[#D4A64A]/20 bg-[#2B0912] text-[#DECDB8] hover:border-[#D4A64A]/60'
                        }`}
                      >
                        <span
                          className="w-4 h-4 shrink-0 border border-[#FAF5EE]/35"
                          style={{ backgroundColor: preset.colorHex }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium leading-tight">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="flex items-center justify-between text-[11px] tracking-[0.16em] uppercase text-[#DECDB8]">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#D4A64A]" />
                    <span>Exploded Layer Anatomy</span>
                  </span>
                  <span className="font-mono-tabular text-[#D4A64A]">
                    {Math.round(explodeAmount * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(explodeAmount * 100)}
                    onChange={(e) => setExplodeAmount(Number(e.target.value) / 100)}
                    aria-label="Exploded Layer Anatomy separation"
                    className="w-full accent-[#D4A64A] cursor-pointer"
                  />
                  {explodeAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setExplodeAmount(0)}
                      className="text-[11px] tracking-[0.12em] uppercase border border-[#D4A64A]/40 px-2.5 py-1 text-[#FAF5EE] hover:border-[#D4A64A] cursor-pointer shrink-0"
                    >
                      Assemble
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Companion Featured Pieces (Photography Only — Non-3D) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#D4A64A]/20 pb-3">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
            Featured Archival Photographs
          </p>
          <span className="text-xs text-[#B59E8C]">
            Click any piece for transparent INR valuation
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COMPANION_IMAGE_PIECES.map((piece) => (
            <button
              key={piece.id}
              type="button"
              onClick={() => onOpenCatalogueProduct?.(piece.catalogueProductId)}
              className="text-left border border-[#D4A64A]/25 bg-[#1B050B] hover:border-[#D4A64A] transition-colors group cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#D4A64A]/15 bg-[#3B0E1A]">
                <img
                  src={piece.imagePath}
                  alt={piece.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#D4A64A] font-semibold">
                  <span>{piece.category}</span>
                  <span className="font-mono-tabular text-[#DECDB8]">
                    {piece.goldWeightGrams.toFixed(1)} g
                  </span>
                </div>
                <h4 className="font-display text-xl text-[#FAF5EE] flex items-center justify-between gap-2">
                  <span>{piece.name}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#D4A64A] shrink-0" />
                </h4>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
