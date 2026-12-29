import * as THREE from 'three';

/**
 * Stylized articulated 3D humanoid walker (facing +Z in local space).
 */
export function createWalkerCharacter() {
  const root = new THREE.Group();
  root.name = 'tactilegrid-walker';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0xe5f34a,
    emissive: 0xcbd92a,
    emissiveIntensity: 0.35,
    roughness: 0.38,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });

  // Ground contact shadow + directional lime feet ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 24),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  root.add(shadow);

  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.5, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe5f34a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.09;
  root.add(footRing);

  // Subtle forward arrow chevron on feet ring (+Z is forward)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.55);
  arrowShape.lineTo(-0.36, -0.2);
  arrowShape.lineTo(0.36, -0.2);
  arrowShape.closePath();
  const arrow = new THREE.Mesh(
    new THREE.ShapeGeometry(arrowShape),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
  );
  arrow.rotation.x = Math.PI / 2;
  arrow.position.set(0, 0.12, 1.72);
  root.add(arrow);

  // Articulated legs (pivoted at hip y = 1.95)
  const makeLeg = (xOff) => {
    const hip = new THREE.Group();
    hip.position.set(xOff, 1.95, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.95, 6, 10), pantsMat);
    thigh.position.y = -0.82;
    thigh.castShadow = true;
    hip.add(thigh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.8), shoeMat);
    shoe.position.set(0, -1.78, 0.18);
    shoe.castShadow = true;
    hip.add(shoe);

    bodyRig.add(hip);
    return hip;
  };
  const leftLeg = makeLeg(-0.3);
  const rightLeg = makeLeg(0.3);

  // Tapered jacket torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 1.75, 12), jacketMat);
  torso.position.y = 2.8;
  torso.castShadow = true;
  bodyRig.add(torso);

  // Tactile lime-yellow hi-vis backpack (clear silhouette from Chase Cam!)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.05, 0.42), packMat);
  backpack.position.set(0, 2.9, -0.56);
  backpack.castShadow = true;
  bodyRig.add(backpack);

  // Articulated arms (pivoted at shoulder y = 3.45)
  const makeArm = (xOff) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOff, 3.45, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.85, 6, 10), jacketMat);
    sleeve.position.y = -0.62;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
    hand.position.y = -1.2;
    shoulder.add(hand);

    bodyRig.add(shoulder);
    return shoulder;
  };
  const leftArm = makeArm(-0.76);
  const rightArm = makeArm(0.76);

  // Head + neck + hair cap + glowing visor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.34, 10), skinMat);
  neck.position.y = 3.78;
  bodyRig.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), skinMat);
  head.position.y = 4.32;
  head.castShadow = true;
  bodyRig.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.53, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.set(0, 4.36, -0.04);
  bodyRig.add(hair);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.22), visorMat);
  visor.position.set(0, 4.32, 0.44);
  bodyRig.add(visor);

  // Subtle vertical pulse ring hovering overhead for instant visibility in Overview mode
  const beaconCap = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshBasicMaterial({ color: 0xe5f34a })
  );
  beaconCap.position.y = 5.65;
  root.add(beaconCap);

  root.userData = {
    bodyRig,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    footRing,
    beaconCap,
    walkPhase: 0,
  };
  return root;
}

export function animateWalker(walker, dt, elapsed, isActivelyMoving) {
  if (!walker?.userData) return;
  const rig = walker.userData;

  if (isActivelyMoving) {
    rig.walkPhase += dt * 9.5;
    const s = Math.sin(rig.walkPhase);
    rig.leftLeg.rotation.x = s * 0.62;
    rig.rightLeg.rotation.x = -s * 0.62;
    rig.leftArm.rotation.x = -s * 0.52;
    rig.rightArm.rotation.x = s * 0.52;
    rig.bodyRig.position.y = Math.abs(Math.cos(rig.walkPhase)) * 0.24;
    rig.bodyRig.rotation.y = s * 0.08;
    rig.bodyRig.rotation.z = Math.cos(rig.walkPhase) * 0.03;
  } else {
    // Relaxed breathing idle stance
    rig.leftLeg.rotation.x *= 0.85;
    rig.rightLeg.rotation.x *= 0.85;
    rig.leftArm.rotation.x *= 0.85;
    rig.rightArm.rotation.x *= 0.85;
    rig.bodyRig.position.y = Math.sin(elapsed * 2.6) * 0.05;
    rig.bodyRig.rotation.y *= 0.85;
    rig.bodyRig.rotation.z *= 0.85;
  }

  rig.beaconCap.rotation.y = elapsed * 2.4;
  rig.beaconCap.position.y = 5.55 + Math.sin(elapsed * 4.5) * 0.25;
  const ringPulse = 1 + Math.sin(elapsed * 5) * 0.08;
  rig.footRing.scale.setScalar(ringPulse);
}

/**
 * Adds rich architectural details & interior furnishings per room type.
 */
export function populateRoomArchitecture(room, wallHolder, dims, mats) {
  const { w, d, wallH, wt } = dims;
  const innerW = Math.max(1.5, w - wt * 2.2);
  const innerD = Math.max(1.5, d - wt * 2.2);

  if (room.type === 'room') {
    // Corner architectural pilasters
    const pGeo = new THREE.BoxGeometry(wt * 1.35, wallH + 0.3, wt * 1.35);
    const pMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 });
    [
      [-w / 2 + wt * 0.5, -d / 2 + wt * 0.5],
      [w / 2 - wt * 0.5, -d / 2 + wt * 0.5],
      [-w / 2 + wt * 0.5, d / 2 - wt * 0.5],
      [w / 2 - wt * 0.5, d / 2 - wt * 0.5],
    ].forEach(([px, pz]) => {
      const pilaster = new THREE.Mesh(pGeo, pMat);
      pilaster.position.set(px, (wallH + 0.3) / 2, pz);
      wallHolder.add(pilaster);
    });

    // Interior desk / conference table & chairs cluster
    if (innerW > 4.5 && innerD > 4.5) {
      const tableW = Math.min(innerW * 0.52, 7.6);
      const tableD = Math.min(innerD * 0.38, 4.2);
      const deskMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.3 });
      const chairMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 });

      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.28, tableD), deskMat);
      tableTop.position.set(0, 1.35, 0);
      tableTop.castShadow = true;
      wallHolder.add(tableTop);

      [
        [-tableW * 0.42, -tableD * 0.38],
        [tableW * 0.42, -tableD * 0.38],
        [-tableW * 0.42, tableD * 0.38],
        [tableW * 0.42, tableD * 0.38],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.3, 0.2), legMat);
        leg.position.set(lx, 0.65, lz);
        wallHolder.add(leg);
      });

      const cols = Math.max(1, Math.min(3, Math.floor(tableW / 2.4)));
      for (let i = 0; i < cols; i++) {
        const cx = cols === 1 ? 0 : (i / (cols - 1) - 0.5) * (tableW * 0.72);
        [-1, 1].forEach((side) => {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.85), chairMat);
          seat.position.set(cx, 0.75, side * (tableD / 2 + 0.78));
          wallHolder.add(seat);
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.16), chairMat);
          back.position.set(cx, 1.2, side * (tableD / 2 + 1.12));
          wallHolder.add(back);
        });
      }

      // Subtle glowing laptop/monitor accent on desk
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.7, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.5 })
      );
      screen.position.set(0, 1.85, -tableD * 0.18);
      wallHolder.add(screen);
    }
  } else if (room.type === 'corridor') {
    // Tactile yellow ribbed guidance strip down centerline
    const isHoriz = w >= d;
    const stripGeo = isHoriz
      ? new THREE.BoxGeometry(Math.max(2, w - 2.2), 0.12, 1.35)
      : new THREE.BoxGeometry(1.35, 0.12, Math.max(2, d - 2.2));
    const stripMat = new THREE.MeshStandardMaterial({
      map: mats.tactileStripTex,
      roughness: 0.5,
      emissive: 0xfacc15,
      emissiveIntensity: 0.12,
    });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.y = 0.06;
    wallHolder.add(strip);
  } else if (room.type === 'exit') {
    // Glowing emerald canopy + EXIT sign box + double glass doors
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.35, metalness: 0.4 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.72, 8.5), 0.42, 2.2), frameMat);
    canopy.position.set(0, wallH + 0.25, d / 2 - 0.6);
    wallHolder.add(canopy);

    const signMat = new THREE.MeshBasicMaterial({ map: mats.exitSignTex });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 0.32), signMat);
    sign.position.set(0, wallH + 1.2, d / 2 - 0.4);
    wallHolder.add(sign);

    const matFloor = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(innerW * 0.6, 6.2), 0.1, Math.min(innerD * 0.35, 2.8)),
      new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.9 })
    );
    matFloor.position.set(0, 0.05, 0);
    wallHolder.add(matFloor);
  } else if (room.type === 'stairs') {
    const stepCount = 7;
    const stepDepth = Math.max(0.65, (d - wt * 2) / stepCount);
    const treadMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.65 });

    for (let s = 0; s < stepCount; s++) {
      const stepH = (wallH * 0.56 * (s + 1)) / stepCount;
      const sMesh = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(1, w - wt * 2.6), stepH, stepDepth * 0.92),
        treadMat
      );
      sMesh.position.set(0, stepH / 2, -d / 2 + wt + stepDepth * (s + 0.5));
      sMesh.castShadow = true;
      wallHolder.add(sMesh);
    }

    // Angled twin metallic handrails
    const rise = wallH * 0.56;
    const run = Math.max(1, d - wt * 2);
    const railLen = Math.hypot(rise, run);
    const railAngle = Math.atan2(rise, run);
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, railLen, 8), railMat);
      rail.position.set(side * (w / 2 - wt * 1.6), rise / 2 + 1.05, 0);
      rail.rotation.x = Math.PI / 2 - railAngle;
      wallHolder.add(rail);
    });
  } else if (room.type === 'elevator') {
    // Sleek vertical glass shaft with metallic frame & glowing cab inside
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.72 });
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(innerW * 0.66, Math.min(wallH * 0.46, 3.4), innerD * 0.66),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    cab.position.y = Math.min(wallH * 0.38, 2.8);
    wallHolder.add(cab);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.55, d * 0.88), metalMat);
    crown.position.y = wallH + 0.28;
    wallHolder.add(crown);

    const indicator = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.32, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    indicator.position.set(0, wallH - 0.65, d / 2 - wt * 0.4);
    wallHolder.add(indicator);
  } else if (room.type === 'restroom') {
    // Partitioned privacy stalls & vanity counter
    const partMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.42 });
    const counterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });

    const stallCount = innerW > 6 ? 3 : 2;
    for (let i = 1; i < stallCount; i++) {
      const px = -innerW / 2 + (innerW / stallCount) * i;
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, innerD * 0.44), partMat);
      divider.position.set(px, 1.4, -innerD * 0.25);
      wallHolder.add(divider);
    }

    const vanity = new THREE.Mesh(new THREE.BoxGeometry(Math.min(innerW * 0.65, 5.2), 1.25, 1.15), counterMat);
    vanity.position.set(0, 0.625, innerD * 0.34);
    wallHolder.add(vanity);
  }
}

/**
 * Adds museum-grade stylized landscape trees & bollards around the architectural maquette slab.
 */
export function populateSiteLandscape(scene) {
  const siteGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x785a46, roughness: 0.9 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.75 }),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.8 }),
  ];

  const treeCoords = [
    [-40, -36, 1.1],
    [-41, -24, 0.85],
    [-40, 26, 1.0],
    [-39, 36, 0.78],
    [40, -35, 1.05],
    [41, -22, 0.82],
    [40, 24, 0.96],
    [39, 35, 0.8],
  ];

  treeCoords.forEach(([x, z, s], i) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(s);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.2, 8), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    t.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.75, 1),
      leafMats[i % leafMats.length]
    );
    crown.position.y = 3.2;
    crown.castShadow = true;
    t.add(crown);

    siteGroup.add(t);
  });

  // Subtle architectural corner light bollards
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });
  const capMat = new THREE.MeshBasicMaterial({ color: 0xe5f34a });
  [
    [-42.5, -42.5],
    [42.5, -42.5],
    [-42.5, 42.5],
    [42.5, 42.5],
  ].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 1.9, 10), bollardMat);
    post.position.set(bx, 0.95, bz);
    siteGroup.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), capMat);
    cap.position.set(bx, 2.0, bz);
    siteGroup.add(cap);
  });

  scene.add(siteGroup);
  return siteGroup;
}