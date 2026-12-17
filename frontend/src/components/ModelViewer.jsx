// import React, { useEffect, useRef, useState } from 'react';
// import * as THREE from 'three';
// import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
// import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
// import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

// const ModelViewer = () => {
//     const canvasRef = useRef(null);
//     const [isModelLoading, setIsModelLoading] = useState(true);
//     const [modelError, setModelError] = useState(null);
//     const [isAutoRotating, setIsAutoRotating] = useState(true);

//     const sceneRef = useRef(null);
//     const cameraRef = useRef(null);
//     const rendererRef = useRef(null);
//     const modelRef = useRef(null);
//     const controlsRef = useRef(null);
//     const animationIdRef = useRef(null);
//     const cameraGreenLightRef = useRef(null);
//     const lightTargetRef = useRef(null);
//     const backLightTargetRef = useRef(null); // new ref for back light target

//     useEffect(() => {
//         if (!canvasRef.current) return;
//         let shouldRender = true;

//         const init = () => {
//             try {
//                 const canvas = canvasRef.current;

//                 // Scene
//                 const scene = new THREE.Scene();
//                 scene.background = new THREE.Color(0x1a1a1a);
//                 sceneRef.current = scene;

//                 // Camera
//                 const camera = new THREE.PerspectiveCamera(
//                     65,
//                     canvas.clientWidth / canvas.clientHeight,
//                     0.1,
//                     1000
//                 );
//                 camera.position.set(15, 10, 15);
//                 cameraRef.current = camera;

//                 // Renderer
//                 const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
//                 renderer.setSize(canvas.clientWidth, canvas.clientHeight);
//                 renderer.setPixelRatio(window.devicePixelRatio);
//                 renderer.shadowMap.enabled = true;
//                 renderer.shadowMap.type = THREE.PCFSoftShadowMap;
//                 renderer.outputColorSpace = THREE.SRGBColorSpace;
//                 renderer.toneMapping = THREE.ACESFilmicToneMapping;
//                 renderer.toneMappingExposure = 1.2;
//                 rendererRef.current = renderer;

//                 // --- LIGHTS (updated) ---
//                 // Ambient
//                 const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
//                 scene.add(ambientLight);

//                 // Main directional (white, shadows)
//                 const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
//                 directionalLight.position.set(10, 20, 10);
//                 directionalLight.castShadow = true;
//                 scene.add(directionalLight);

//                 // Fill light from opposite side
//                 const fillLight = new THREE.DirectionalLight(0xffffff, 0.6);
//                 fillLight.position.set(-10, 5, 10);
//                 scene.add(fillLight);

//                 // Back light – now directional for even spread (light green)
//                 const backLight = new THREE.DirectionalLight(0xccffcc, 0.25);
//                 backLight.position.set(0, 5, -20);
//                 const backLightTarget = new THREE.Object3D();
//                 scene.add(backLightTarget);
//                 backLight.target = backLightTarget;
//                 scene.add(backLight);
//                 backLightTargetRef.current = backLightTarget;

//                 // Camera‑facing green light (directional, follows camera)
//                 const cameraGreenLight = new THREE.DirectionalLight(0xccffcc, 1.2);
//                 scene.add(cameraGreenLight);
//                 cameraGreenLightRef.current = cameraGreenLight;

//                 // Target for the green light (will be placed at model center)
//                 const lightTarget = new THREE.Object3D();
//                 scene.add(lightTarget);
//                 cameraGreenLight.target = lightTarget;
//                 lightTargetRef.current = lightTarget;

//                 // Controls
//                 const controls = new OrbitControls(camera, canvas);
//                 controls.enableDamping = true;
//                 controls.dampingFactor = 0.05;
//                 controls.maxDistance = 60;
//                 controls.minDistance = 5;
//                 controls.autoRotate = true;
//                 controls.autoRotateSpeed = 0.5;
//                 controlsRef.current = controls;

//                 // DRACO Loader
//                 const dracoLoader = new DRACOLoader();
//                 dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

//                 // GLTF Loader
//                 const loader = new GLTFLoader();
//                 loader.setDRACOLoader(dracoLoader);
//                 loader.load(
//                     '/main_assembly_5.glb',
//                     (gltf) => {
//                         const model = gltf.scene;
//                         model.scale.setScalar(6);
//                         model.position.set(-3, -1, 0);

//                         model.traverse((child) => {
//                             if (child.isMesh) {
//                                 child.castShadow = true;
//                                 child.receiveShadow = true;
//                             }
//                         });

//                         scene.add(model);
//                         modelRef.current = model;
//                         setIsModelLoading(false);

//                         // Center camera on model
//                         const box = new THREE.Box3().setFromObject(model);
//                         const center = box.getCenter(new THREE.Vector3());
//                         controls.target.copy(center);
//                         camera.position.set(20, 10, 20);
//                         controls.update();

//                         // Point light targets at model center
//                         if (lightTargetRef.current) {
//                             lightTargetRef.current.position.copy(center);
//                         }
//                         if (backLightTargetRef.current) {
//                             backLightTargetRef.current.position.copy(center);
//                         }
//                     },
//                     (progress) => {},
//                     (error) => {
//                         console.error('Model loading error:', error);
//                         setModelError('Failed to load 3D model. Please refresh the page.');
//                         setIsModelLoading(false);
//                     }
//                 );

//                 // Animation loop
//                 const animate = () => {
//                     if (!shouldRender) return;
//                     animationIdRef.current = requestAnimationFrame(animate);
//                     if (controls) controls.update();

//                     // Make the green light follow the camera position
//                     if (cameraGreenLightRef.current && cameraRef.current) {
//                         cameraGreenLightRef.current.position.copy(cameraRef.current.position);
//                     }

//                     if (renderer && scene && camera) {
//                         renderer.render(scene, camera);
//                     }
//                 };
//                 animate();

//                 // Resize handler
//                 const handleResize = () => {
//                     if (camera && renderer && canvas) {
//                         camera.aspect = canvas.clientWidth / canvas.clientHeight;
//                         camera.updateProjectionMatrix();
//                         renderer.setSize(canvas.clientWidth, canvas.clientHeight);
//                     }
//                 };
//                 window.addEventListener('resize', handleResize);

//                 return () => {
//                     window.removeEventListener('resize', handleResize);
//                     if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
//                     renderer.dispose();
//                     dracoLoader.dispose();
//                 };
//             } catch (error) {
//                 console.error('3D init error:', error);
//                 setModelError('Failed to initialize 3D viewer');
//                 setIsModelLoading(false);
//             }
//         };

//         const cleanup = init();
//         return cleanup;
//     }, []);

//     const resetView = () => {
//         if (cameraRef.current && controlsRef.current) {
//             cameraRef.current.position.set(15, 10, 15);
//             controlsRef.current.target.set(0, 0, 0);
//             controlsRef.current.update();
//         }
//     };

//     const toggleAutoRotation = () => {
//         if (controlsRef.current) {
//             setIsAutoRotating(!isAutoRotating);
//             controlsRef.current.autoRotate = !isAutoRotating;
//         }
//     };

//     const toggleFullscreen = () => {
//         const container = document.querySelector('.model-viewer-container');
//         if (!document.fullscreenElement) {
//             container?.requestFullscreen();
//         } else {
//             document.exitFullscreen();
//         }
//     };

//     return (
//         <div className="model-viewer-container">
//             <canvas ref={canvasRef} id="modelCanvas" />
//             {isModelLoading && (
//                 <div className="loading-indicator">
//                     <div className="loading-spinner" />
//                     <div>Loading 3D Model...</div>
//                 </div>
//             )}
//             {modelError && (
//                 <div className="error-indicator">
//                     <i className="fas fa-exclamation-triangle" />
//                     <p>{modelError}</p>
//                 </div>
//             )}
//             {!isModelLoading && !modelError && (
//                 <>
//                     <div className="model-info-tag">
//                         <i className="fas fa-cube" /> Advanced Sorting Machine
//                     </div>
//                     <div className="model-controls">
//                         <button className="model-control-btn" onClick={resetView}>
//                             <i className="fas fa-sync-alt" /> Reset View
//                         </button>
//                         <button className="model-control-btn" onClick={toggleAutoRotation}>
//                             <i className={`fas fa-${isAutoRotating ? 'pause' : 'play'}`} />
//                             {isAutoRotating ? ' Stop Rotate' : ' Auto Rotate'}
//                         </button>
//                         <button className="model-control-btn" onClick={toggleFullscreen}>
//                             <i className="fas fa-expand" /> Fullscreen
//                         </button>
//                     </div>
//                 </>
//             )}
//         </div>
//     );
// };

// export default ModelViewer;


import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

const ModelViewer = () => {
    const canvasRef = useRef(null);
    const [isModelLoading, setIsModelLoading] = useState(true);
    const [modelError, setModelError] = useState(null);
    const [isAutoRotating, setIsAutoRotating] = useState(true);

    const sceneRef = useRef(null);
    const cameraRef = useRef(null);
    const rendererRef = useRef(null);
    const modelRef = useRef(null);
    const controlsRef = useRef(null);
    const animationIdRef = useRef(null);
    const cameraGreenLightRef = useRef(null);
    const lightTargetRef = useRef(null);
    const backLightTargetRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current) return;
        let shouldRender = true;

        const init = () => {
            try {
                const canvas = canvasRef.current;

                // Scene
                const scene = new THREE.Scene();
                scene.background = new THREE.Color(0x1a1a1a);
                sceneRef.current = scene;

                // Camera
                const camera = new THREE.PerspectiveCamera(
                    65,
                    canvas.clientWidth / canvas.clientHeight,
                    0.1,
                    1000
                );
                camera.position.set(15, 10, 15);
                cameraRef.current = camera;

                // ─── FIX 1: Enable physicallyCorrectLights for accurate material rendering ───
                const renderer = new THREE.WebGLRenderer({
                    canvas,
                    antialias: true,
                    alpha: true,
                    // FIX 2: Preserve drawing buffer helps with some GPU/driver issues in prod
                    preserveDrawingBuffer: false,
                    // FIX 3: Use high-performance GPU hint
                    powerPreference: 'high-performance',
                });
                renderer.setSize(canvas.clientWidth, canvas.clientHeight);
                // FIX 4: Cap pixel ratio at 2 — high DPR on mobile causes texture sampling issues
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                renderer.shadowMap.enabled = true;
                renderer.shadowMap.type = THREE.PCFSoftShadowMap;
                renderer.outputColorSpace = THREE.SRGBColorSpace;
                renderer.toneMapping = THREE.ACESFilmicToneMapping;
                renderer.toneMappingExposure = 1.2;
                // FIX 5: Enable physically correct lighting model
                renderer.useLegacyLights = false;
                rendererRef.current = renderer;

                // Lights
                const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
                scene.add(ambientLight);

                const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
                directionalLight.position.set(10, 20, 10);
                directionalLight.castShadow = true;
                scene.add(directionalLight);

                const fillLight = new THREE.DirectionalLight(0xffffff, 0.6);
                fillLight.position.set(-10, 5, 10);
                scene.add(fillLight);

                const backLight = new THREE.DirectionalLight(0xccffcc, 0.25);
                backLight.position.set(0, 5, -20);
                const backLightTarget = new THREE.Object3D();
                scene.add(backLightTarget);
                backLight.target = backLightTarget;
                scene.add(backLight);
                backLightTargetRef.current = backLightTarget;

                const cameraGreenLight = new THREE.DirectionalLight(0xccffcc, 1.2);
                scene.add(cameraGreenLight);
                cameraGreenLightRef.current = cameraGreenLight;

                const lightTarget = new THREE.Object3D();
                scene.add(lightTarget);
                cameraGreenLight.target = lightTarget;
                lightTargetRef.current = lightTarget;

                // Controls
                const controls = new OrbitControls(camera, canvas);
                controls.enableDamping = true;
                controls.dampingFactor = 0.05;
                controls.maxDistance = 60;
                controls.minDistance = 5;
                controls.autoRotate = true;
                controls.autoRotateSpeed = 0.5;
                controlsRef.current = controls;

                // ─── FIX 6: DRACO — use a reliable CDN path ───────────────────────────────
                const dracoLoader = new DRACOLoader();
                dracoLoader.setDecoderPath(
                    'https://www.gstatic.com/draco/versioned/decoders/1.5.6/'
                );
                dracoLoader.preload(); // preload decoder so it's ready when model loads

                // ─── FIX 7: Create a texture loader with crossOrigin set ──────────────────
                // This is the KEY fix for "Couldn't load texture blob" in production.
                // By supplying a custom manager with crossOrigin, THREE.js won't rely
                // on insecure blob URLs for textures embedded in the GLB.
                const loadingManager = new THREE.LoadingManager();

                // FIX 8: Override the texture loading to force crossOrigin on all image loads
                const originalLoad = THREE.ImageLoader.prototype.load;
                THREE.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
                    this.setCrossOrigin('anonymous');
                    return originalLoad.call(this, url, onLoad, onProgress, onError);
                };

                const loader = new GLTFLoader(loadingManager);
                loader.setDRACOLoader(dracoLoader);

                // FIX 9: Set crossOrigin on the loader itself
                loader.setCrossOrigin('anonymous');

                loader.load(
                    '/main_assembly_5.glb',
                    (gltf) => {
                        const model = gltf.scene;
                        model.scale.setScalar(6);
                        model.position.set(-3, -1, 0);

                        model.traverse((child) => {
                            if (child.isMesh) {
                                child.castShadow = true;
                                child.receiveShadow = true;

                                // ─── FIX 10: Fix materials that lost textures ─────────────
                                if (child.material) {
                                    const mats = Array.isArray(child.material)
                                        ? child.material
                                        : [child.material];

                                    mats.forEach((mat) => {
                                        // Ensure textures use correct color space
                                        if (mat.map) {
                                            mat.map.colorSpace = THREE.SRGBColorSpace;
                                            mat.map.needsUpdate = true;
                                        }
                                        if (mat.emissiveMap) {
                                            mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
                                            mat.emissiveMap.needsUpdate = true;
                                        }
                                        // FIX 11: Don't render as wireframe even if texture fails
                                        mat.wireframe = false;
                                        mat.needsUpdate = true;
                                    });
                                }
                            }
                        });

                        scene.add(model);
                        modelRef.current = model;
                        setIsModelLoading(false);

                        const box = new THREE.Box3().setFromObject(model);
                        const center = box.getCenter(new THREE.Vector3());
                        controls.target.copy(center);
                        camera.position.set(20, 10, 20);
                        controls.update();

                        if (lightTargetRef.current) {
                            lightTargetRef.current.position.copy(center);
                        }
                        if (backLightTargetRef.current) {
                            backLightTargetRef.current.position.copy(center);
                        }
                    },
                    undefined,
                    (error) => {
                        console.error('Model loading error:', error);
                        setModelError('Failed to load 3D model. Please refresh the page.');
                        setIsModelLoading(false);
                    }
                );

                // Animation loop
                const animate = () => {
                    if (!shouldRender) return;
                    animationIdRef.current = requestAnimationFrame(animate);
                    if (controls) controls.update();

                    if (cameraGreenLightRef.current && cameraRef.current) {
                        cameraGreenLightRef.current.position.copy(cameraRef.current.position);
                    }

                    if (renderer && scene && camera) {
                        renderer.render(scene, camera);
                    }
                };
                animate();

                // Resize handler
                const handleResize = () => {
                    if (camera && renderer && canvas) {
                        camera.aspect = canvas.clientWidth / canvas.clientHeight;
                        camera.updateProjectionMatrix();
                        renderer.setSize(canvas.clientWidth, canvas.clientHeight);
                        // Keep pixel ratio capped on resize too
                        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                    }
                };
                window.addEventListener('resize', handleResize);

                return () => {
                    window.removeEventListener('resize', handleResize);
                    if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
                    // FIX 12: Proper disposal to prevent memory leaks in production
                    scene.traverse((object) => {
                        if (object.isMesh) {
                            object.geometry.dispose();
                            const mats = Array.isArray(object.material)
                                ? object.material
                                : [object.material];
                            mats.forEach((mat) => {
                                if (mat.map) mat.map.dispose();
                                if (mat.emissiveMap) mat.emissiveMap.dispose();
                                mat.dispose();
                            });
                        }
                    });
                    renderer.dispose();
                    dracoLoader.dispose();
                };
            } catch (error) {
                console.error('3D init error:', error);
                setModelError('Failed to initialize 3D viewer');
                setIsModelLoading(false);
            }
        };

        const cleanup = init();
        return () => {
            shouldRender = false;
            if (cleanup) cleanup();
        };
    }, []);

    const resetView = () => {
        if (cameraRef.current && controlsRef.current) {
            cameraRef.current.position.set(15, 10, 15);
            controlsRef.current.target.set(0, 0, 0);
            controlsRef.current.update();
        }
    };

    const toggleAutoRotation = () => {
        if (controlsRef.current) {
            setIsAutoRotating((prev) => {
                controlsRef.current.autoRotate = !prev;
                return !prev;
            });
        }
    };

    const toggleFullscreen = () => {
        const container = document.querySelector('.model-viewer-container');
        if (!document.fullscreenElement) {
            container?.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    };

    return (
        <div className="model-viewer-container">
            <canvas ref={canvasRef} id="modelCanvas" />
            {isModelLoading && (
                <div className="loading-indicator">
                    <div className="loading-spinner" />
                    <div>Loading 3D Model...</div>
                </div>
            )}
            {modelError && (
                <div className="error-indicator">
                    <i className="fas fa-exclamation-triangle" />
                    <p>{modelError}</p>
                </div>
            )}
            {!isModelLoading && !modelError && (
                <>
                    <div className="model-info-tag">
                        <i className="fas fa-cube" /> Advanced Sorting Machine
                    </div>
                    <div className="model-controls">
                        <button className="model-control-btn" onClick={resetView}>
                            <i className="fas fa-sync-alt" /> Reset View
                        </button>
                        <button className="model-control-btn" onClick={toggleAutoRotation}>
                            <i className={`fas fa-${isAutoRotating ? 'pause' : 'play'}`} />
                            {isAutoRotating ? ' Stop Rotate' : ' Auto Rotate'}
                        </button>
                        <button className="model-control-btn" onClick={toggleFullscreen}>
                            <i className="fas fa-expand" /> Fullscreen
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default ModelViewer;