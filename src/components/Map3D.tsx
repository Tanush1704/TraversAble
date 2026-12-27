import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import { buildingNodes } from '../data/building';
import type { RouteResult } from '../types';
import { featureFlags } from '../config/features';

function RouteLine({ route, color, y }: { route: RouteResult | null; color: string; y: number }) {
  if (!route) return null;
  return <>{route.nodeIds.slice(0, -1).map((id, index) => { const a = buildingNodes.find((n) => n.id === id)!; const b = buildingNodes.find((n) => n.id === route.nodeIds[index + 1])!; return <mesh key={`${id}-${b.id}`} position={[(a.x + b.x) / 10 - 5, y + 0.2, (a.y + b.y) / 18 - 5]}><boxGeometry args={[Math.max(0.12, Math.abs(a.x - b.x) / 10), 0.07, Math.max(0.12, Math.abs(a.y - b.y) / 18)]} /><meshBasicMaterial color={color} transparent opacity={0.72} /></mesh>; })}</>;
}

export default function Map3D({ primary, backup, floor }: { primary: RouteResult | null; backup: RouteResult | null; floor: 0 | 1 }) {
  if (!featureFlags.threeD) return <div className="map-canvas map-fallback"><div><strong>3D map disabled</strong><span>Enable it with VITE_ENABLE_3D=true.</span></div></div>;
  return <div className="map-canvas"><Canvas camera={{ position: [0, 12, 11], fov: 42 }}>
    <ambientLight intensity={1.5} /><directionalLight position={[4, 8, 2]} intensity={2} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}><planeGeometry args={[12, 10]} /><meshStandardMaterial color="#10202c" /></mesh>
    <gridHelper args={[12, 12, '#2a4650', '#19303a']} position={[0, -0.14, 0]} />
    <RouteLine route={backup} color="#eea64b" y={floor === 0 ? 0 : 0.4} /><RouteLine route={primary} color="#6ce5be" y={floor === 0 ? 0 : 0.4} />
    {buildingNodes.filter((node) => node.floor === floor).map((node) => <group key={node.id} position={[node.x / 10 - 5, 0.05, node.y / 18 - 5]}>
      <mesh><boxGeometry args={[node.kind === 'corridor' ? 1.3 : 1.15, 0.24, node.kind === 'corridor' ? 0.45 : 0.75]} /><meshStandardMaterial color={node.kind === 'lift' ? '#b994f9' : node.kind === 'room' ? '#244052' : '#19313a'} emissive={node.kind === 'lift' ? '#4c2870' : '#0b1820'} emissiveIntensity={0.45} /></mesh>
      <Text position={[0, 0.4, 0]} fontSize={0.19} color="#e5f4f1" anchorX="center" maxWidth={1.8}>{node.label.replace(' · Ground', '').replace(' · Level 1', '')}</Text>
    </group>)}
    <OrbitControls enablePan={false} minDistance={8} maxDistance={18} />
  </Canvas><div className="map-label"><span className="live-dot" /> Simulation map · Level {floor === 0 ? 'G' : '1'}</div></div>;
}
