"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, useTexture } from "@react-three/drei";
import {
  AdditiveBlending,
  BackSide,
  CatmullRomCurve3,
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";
import { ArrowRight } from "lucide-react";
import { Flag } from "@/components/flag";
import { siteConfig } from "@/config/site";
import { arcPoints, latLngToVector3 } from "./geo";
import {
  arcFragment,
  arcVertex,
  atmosphereFragment,
  atmosphereVertex,
  cloudsFragment,
  earthFragment,
  earthVertex,
} from "./shaders";

export type GlobeCountry = {
  slug: string;
  iso: string;
  name: string;
  tagline: string;
  comingSoon?: boolean;
  accent: string;
  lat: number;
  lng: number;
};

type Props = {
  countries: GlobeCountry[];
  active: string | null;
  onActiveChange: (slug: string | null) => void;
  discoverLabel: string;
  originLabel: string;
  /** Lien vers la page pays (calculé hors du canvas : Html n'hérite pas des contextes React). */
  hrefFor: (slug: string) => string;
  onNavigate: (slug: string) => void;
  onReady?: () => void;
};

const RADIUS = 1;
// Soleil en haut à gauche, légèrement devant : Afrique et Europe de jour, l'Asie bascule dans la nuit
const SUN = new Vector3(-0.9, 0.45, 0.75).normalize();
const ORIGIN = latLngToVector3(siteConfig.origin.latitude, siteConfig.origin.longitude, RADIUS);
// Orientation de départ : l'Afrique de l'Ouest / l'Europe face à la caméra
const FACE = latLngToVector3(28, -4, 1);
const START_ROT_Y = -Math.atan2(FACE.x, FACE.z);

function Earth({ onLoaded }: { onLoaded: () => void }) {
  const [day, night, water, clouds] = useTexture([
    "/textures/earth-day.jpg",
    "/textures/earth-night.jpg",
    "/textures/earth-water.jpg",
    "/textures/earth-clouds.jpg",
  ]);
  const gl = useThree((s) => s.gl);

  const { earthMat, cloudMat } = useMemo(() => {
    [day, night].forEach((t) => (t.colorSpace = SRGBColorSpace));
    [day, night, clouds].forEach((t) => (t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())));
    return {
      earthMat: new ShaderMaterial({
        vertexShader: earthVertex,
        fragmentShader: earthFragment,
        uniforms: { dayMap: { value: day }, nightMap: { value: night }, waterMap: { value: water }, sunDir: { value: SUN }, opacity: { value: 1 } },
      }),
      cloudMat: new ShaderMaterial({
        vertexShader: earthVertex,
        fragmentShader: cloudsFragment,
        uniforms: { cloudMap: { value: clouds }, sunDir: { value: SUN }, opacity: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    };
  }, [day, night, water, clouds, gl]);

  const cloudsRef = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (cloudsRef.current) cloudsRef.current.rotation.y += dt * 0.012;
  });
  useEffect(onLoaded, [onLoaded]);

  return (
    <>
      <mesh material={earthMat}>
        <sphereGeometry args={[RADIUS, 96, 96]} />
      </mesh>
      <mesh ref={cloudsRef} material={cloudMat} scale={1.012}>
        <sphereGeometry args={[RADIUS, 64, 64]} />
      </mesh>
    </>
  );
}

function Atmosphere() {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        uniforms: { glowColor: { value: new Color("#4f8dff") }, opacity: { value: 1.15 } },
        blending: AdditiveBlending,
        side: BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  return (
    <mesh material={mat} scale={1.16}>
      <sphereGeometry args={[RADIUS, 64, 64]} />
    </mesh>
  );
}

function Arc({ country, index, isActive }: { country: GlobeCountry; index: number; isActive: boolean }) {
  const geometry = useMemo(() => {
    const to = latLngToVector3(country.lat, country.lng, RADIUS);
    const curve = new CatmullRomCurve3(arcPoints(ORIGIN, to, RADIUS * 1.005));
    return new TubeGeometry(curve, 96, 0.0045, 6, false);
  }, [country.lat, country.lng]);

  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: arcVertex,
        fragmentShader: arcFragment,
        uniforms: {
          time: { value: 0 },
          draw: { value: 0 },
          highlight: { value: 0 },
          offset: { value: index * 0.17 },
          colorA: { value: new Color("#ffb547") },
          colorB: { value: new Color("#f7731f") },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [index],
  );

  const start = useRef<number | null>(null);
  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    start.current ??= t;
    const u = mat.uniforms;
    u.time.value = t;
    // tracé progressif, décalé arc par arc
    u.draw.value = MathUtils.clamp((t - start.current - 0.4 - index * 0.12) / 1.4, 0, 1.001);
    u.highlight.value = MathUtils.damp(u.highlight.value, isActive ? 1 : 0, 8, dt);
  });

  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={mat} renderOrder={2} />;
}

function Marker({
  country,
  isActive,
  onEnter,
  onLeave,
  discoverLabel,
  href,
  onNavigate,
}: {
  country: GlobeCountry;
  isActive: boolean;
  onEnter: () => void;
  onLeave: () => void;
  discoverLabel: string;
  href: string;
  onNavigate: () => void;
}) {
  const pos = useMemo(() => latLngToVector3(country.lat, country.lng, RADIUS * 1.006), [country.lat, country.lng]);
  const ring = useRef<Mesh>(null);
  const dot = useRef<Mesh>(null);

  useFrame(({ clock }, dt) => {
    const k = (clock.getElapsedTime() * 0.8) % 1;
    if (ring.current) {
      ring.current.scale.setScalar(1 + k * 2.2);
      (ring.current.material as MeshBasicMaterial).opacity = (1 - k) * (isActive ? 1 : 0.6);
    }
    if (dot.current) {
      const s = MathUtils.damp(dot.current.scale.x, isActive ? 1.8 : 1, 10, dt);
      dot.current.scale.setScalar(s);
    }
  });

  return (
    <group position={pos} onUpdate={(g) => g.lookAt(pos.clone().multiplyScalar(2))}>
      <mesh ref={dot}>
        <circleGeometry args={[0.012, 20]} />
        <meshBasicMaterial color={isActive ? "#ffffff" : "#ffb547"} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.012, 0.016, 32]} />
        <meshBasicMaterial color="#f7731f" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* zone de survol plus large que le point visible */}
      <mesh
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onEnter();
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          onLeave();
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onEnter();
        }}
      >
        <circleGeometry args={[0.07, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {isActive && (
        <Html position={[0, 0, 0.02]} center={false} zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
          <div
            className="glass dark pointer-events-auto w-56 -translate-x-1/2 -translate-y-[calc(100%+18px)] rounded-2xl p-4 text-foreground shadow-glow"
            style={{ borderColor: `${country.accent}aa` }}
            onPointerEnter={onEnter}
            onPointerLeave={onLeave}
          >
            <div className="flex items-center gap-3">
              <Flag iso={country.iso} className="h-6 w-9" />
              <p className="font-display text-lg leading-none font-semibold">{country.name}</p>
            </div>
            {country.comingSoon && <span className="mt-2 inline-block rounded-full bg-amber/20 px-2 py-0.5 text-[10px] font-semibold text-amber uppercase">⏳ Bientôt</span>}
            <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{country.tagline}</p>
            <a
              href={href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate();
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-105"
            >
              {discoverLabel} <ArrowRight className="size-3.5" />
            </a>
          </div>
        </Html>
      )}
    </group>
  );
}

function OriginMarker({ label }: { label: string }) {
  const pos = useMemo(() => ORIGIN.clone().multiplyScalar(1.006), []);
  return (
    <group position={pos} onUpdate={(g) => g.lookAt(pos.clone().multiplyScalar(2))}>
      <mesh>
        <circleGeometry args={[0.016, 24]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh>
        <ringGeometry args={[0.022, 0.028, 32]} />
        <meshBasicMaterial color="#ffb547" toneMapped={false} />
      </mesh>
      <Html position={[0, 0, 0.02]} style={{ pointerEvents: "none" }} zIndexRange={[20, 0]}>
        <span className="ml-3 -translate-y-1/2 rounded-full bg-night/70 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-white backdrop-blur">
          {label}
        </span>
      </Html>
    </group>
  );
}

function Globe({ countries, active, onActiveChange, discoverLabel, originLabel, hrefFor, onNavigate, onReady }: Props) {
  const spin = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = useThree((s) => s.pointer);
  const [loaded, setLoaded] = useState(false);
  const appear = useRef(0);

  const enter = (slug: string) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    onActiveChange(slug);
  };
  const leave = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => onActiveChange(null), 350);
  };

  useFrame((_, dt) => {
    if (!spin.current || !tilt.current) return;
    // rotation lente vers l'est (Europe → Russie → Chine), suspendue pendant le survol
    if (!active) spin.current.rotation.y -= dt * 0.04;
    // légère parallaxe selon la souris
    tilt.current.rotation.x = MathUtils.damp(tilt.current.rotation.x, 0.32 - pointer.y * 0.08, 3, dt);
    tilt.current.rotation.z = MathUtils.damp(tilt.current.rotation.z, -0.12 + pointer.x * 0.05, 3, dt);
    // apparition en douceur
    if (loaded) {
      appear.current = MathUtils.damp(appear.current, 1, 2.2, dt);
      tilt.current.scale.setScalar(0.86 + appear.current * 0.14);
    }
  });

  return (
    <group ref={tilt} rotation={[0.32, 0, -0.12]} scale={0.86}>
      <group ref={spin} rotation={[0, START_ROT_Y, 0]}>
        <Earth
          onLoaded={() => {
            setLoaded(true);
            onReady?.();
          }}
        />
        {loaded &&
          countries.map((c, i) => <Arc key={c.slug} country={c} index={i} isActive={active === c.slug} />)}
        {loaded && <OriginMarker label={originLabel} />}
        {loaded &&
          countries.map((c) => (
            <Marker
              key={c.slug}
              country={c}
              isActive={active === c.slug}
              onEnter={() => enter(c.slug)}
              onLeave={leave}
              discoverLabel={discoverLabel}
              href={hrefFor(c.slug)}
              onNavigate={() => onNavigate(c.slug)}
            />
          ))}
      </group>
      <Atmosphere />
    </group>
  );
}

/** Scène complète, chargée à la demande (jamais rendue côté serveur). */
export default function GlobeScene(props: Props) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Met le rendu en pause quand le globe sort de l'écran
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapper} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 4], fov: 35, near: 0.1, far: 20 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onPointerMissed={() => props.onActiveChange(null)}
      >
        <Suspense fallback={null}>
          <Globe {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
}
