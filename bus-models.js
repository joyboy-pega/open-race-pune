import * as THREE from 'three';

    // Shared high-craft PBR materials
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: 0.78, metalness: 0.05 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.28, metalness: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.15, metalness: 0.95 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1220,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.1 });
    const guardBarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.75 });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8dc,
      emissiveIntensity: 1.2
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 0.9
    });

    function makeTextTexture(width, height, drawFn) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      drawFn(ctx, width, height);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function makePlateMesh(bgColor, textColor, line1, line2) {
      const tex = makeTextTexture(160, 80, (ctx, w, h) => {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = textColor;
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(line1, w / 2, 34);
        ctx.fillText(line2, w / 2, 64);
      });
      return new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.2),
        new THREE.MeshBasicMaterial({ map: tex })
      );
    }

    function addSideMirrors(bodyGroup, width, chassisY, height, length) {
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06), darkTrimMat);
        arm.position.set(side * (width * 0.5 + 0.14), chassisY + height * 0.76, length * 0.5 + 0.12);
        bodyGroup.add(arm);

        const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), darkTrimMat);
        stalk.position.set(side * (width * 0.5 + 0.28), chassisY + height * 0.68, length * 0.5 + 0.14);
        bodyGroup.add(stalk);

        const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.1), darkTrimMat);
        mirrorHead.position.set(side * (width * 0.5 + 0.28), chassisY + height * 0.55, length * 0.5 + 0.14);
        mirrorHead.castShadow = true;
        bodyGroup.add(mirrorHead);
      }
    }

    function createRoundedExtrudeBox(w, h, d, radius = 0.08, segments = 4) {
      const shape = new THREE.Shape();
      const hw = w * 0.5 - radius;
      const hh = h * 0.5 - radius;
      shape.moveTo(-hw, -hh - radius);
      shape.lineTo(hw, -hh - radius);
      shape.quadraticCurveTo(hw + radius, -hh - radius, hw + radius, -hh);
      shape.lineTo(hw + radius, hh);
      shape.quadraticCurveTo(hw + radius, hh + radius, hw, hh + radius);
      shape.lineTo(-hw, hh + radius);
      shape.quadraticCurveTo(-hw - radius, hh + radius, -hw - radius, hh);
      shape.lineTo(-hw - radius, -hh);
      shape.quadraticCurveTo(-hw - radius, -hh - radius, -hw, -hh - radius);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - radius * 2,
        bevelEnabled: true,
        bevelSegments: segments,
        steps: 1,
        bevelSize: radius,
        bevelThickness: radius
      });
      geo.center();
      return geo;
    }

    function createOlectraRoofPodGeo(w, d) {
      const shape = new THREE.Shape();
      const hd = d * 0.5;
      shape.moveTo(-hd, 0);
      shape.lineTo(hd * 0.85, 0);
      shape.quadraticCurveTo(hd, 0.02, hd * 0.92, 0.32);
      shape.quadraticCurveTo(hd * 0.72, 0.48, hd * 0.25, 0.5);
      shape.lineTo(-hd * 0.65, 0.5);
      shape.quadraticCurveTo(-hd * 0.96, 0.46, -hd, 0);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: w - 0.16,
        bevelEnabled: true,
        bevelSegments: 4,
        bevelSize: 0.08,
        bevelThickness: 0.08
      });
      geo.center();
      geo.rotateY(Math.PI / 2);
      return geo;
    }

    export function createPMPMLBus(config) {
      const group = new THREE.Group();
      const bodyGroup = new THREE.Group();
      group.add(bodyGroup);

      const {
        variant,
        length,
        width,
        height,
        bodyColor,
        beltColor
      } = config;

      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: bodyColor,
        roughness: 0.22,
        metalness: 0.06,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12
      });
      const beltMat = new THREE.MeshStandardMaterial({
        color: beltColor,
        roughness: 0.3
      });

      const chassisY = 0.46;
      const frontZ = length * 0.5;
      const rearZ = -length * 0.5;

      // 1. Smooth beveled lower body shell
      const lowerH = height * 0.42;
      const lowerBody = new THREE.Mesh(
        createRoundedExtrudeBox(width, lowerH, length, 0.09, 4),
        bodyMat
      );
      lowerBody.position.y = chassisY + lowerH * 0.5;
      lowerBody.castShadow = true;
      lowerBody.receiveShadow = true;
      bodyGroup.add(lowerBody);

      // 2. Signature thin yellow/amber beltline stripe below windows
      const belt = new THREE.Mesh(new THREE.BoxGeometry(width + 0.015, 0.065, length - 0.14), beltMat);
      belt.position.y = chassisY + lowerH - 0.02;
      bodyGroup.add(belt);

      // 3. Upper window greenhouse (glossy dark glass)
      const glassH = height * 0.42;
      const windowBelt = new THREE.Mesh(
        createRoundedExtrudeBox(width * 0.985, glassH, length * 0.985, 0.06, 3),
        glassMat
      );
      windowBelt.position.y = chassisY + lowerH + glassH * 0.5;
      bodyGroup.add(windowBelt);

      // Double-leaf passenger boarding doors (right/curb side)
      for (const dz of [length * 0.28, -length * 0.12]) {
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, height * 0.72, 0.92), darkTrimMat);
        doorFrame.position.set(width * 0.5 + 0.005, chassisY + height * 0.4, dz);
        bodyGroup.add(doorFrame);

        for (const leaf of [-0.21, 0.21]) {
          const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.035, height * 0.62, 0.36), glassMat);
          doorGlass.position.set(width * 0.5 + 0.008, chassisY + height * 0.42, dz + leaf);
          bodyGroup.add(doorGlass);
        }
      }

      // Side window pillars / framing
      if (variant === 'ev-white') {
        // Olectra style: large flush panoramic windows with slim rear pillars
        for (const pz of [-length * 0.36, -length * 0.08, length * 0.24]) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.01, glassH, 0.09), darkTrimMat);
          pillar.position.set(0, chassisY + lowerH + glassH * 0.5, pz);
          bodyGroup.add(pillar);
        }

        // Green "smart e-bus" squiggle graphic on both sides
        const evSideTex = makeTextTexture(256, 128, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(20, 68);
          ctx.lineTo(55, 36);
          ctx.lineTo(80, 74);
          ctx.lineTo(115, 34);
          ctx.lineTo(145, 70);
          ctx.lineTo(185, 50);
          ctx.stroke();
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(185, 38, 22, 24);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText('smart e-bus', 36, 108);
        });
        const evSideMat = new THREE.MeshBasicMaterial({ map: evSideTex, transparent: true });
        for (const side of [-1, 1]) {
          const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), evSideMat);
          decal.rotation.y = side * (Math.PI / 2);
          decal.position.set(side * (width * 0.5 + 0.015), chassisY + lowerH + glassH * 0.48, length * 0.08);
          bodyGroup.add(decal);
        }
      } else {
        // Tata Marcopolo Blue & Green: body-colored pillars + horizontal guard bars
        const pillarCount = 6;
        for (let i = 0; i < pillarCount; i++) {
          const pz = -length * 0.44 + (i * (length * 0.88)) / (pillarCount - 1);
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.015, glassH + 0.02, 0.13), bodyMat);
          pillar.position.set(0, chassisY + lowerH + glassH * 0.5, pz);
          bodyGroup.add(pillar);
        }
        // Horizontal safety guard bars across side windows
        for (const barOffset of [0.18, 0.34]) {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.03, 0.03, length * 0.78),
            guardBarMat
          );
          bar.position.set(0, chassisY + lowerH + barOffset, -length * 0.05);
          bodyGroup.add(bar);
        }
      }

      // 4. Smooth beveled roof cap & variant roof equipment
      const roofH = height * 0.16;
      const roof = new THREE.Mesh(
        createRoundedExtrudeBox(width * 0.99, roofH, length * 0.99, 0.12, 4),
        bodyMat
      );
      roof.position.y = chassisY + lowerH + glassH + roofH * 0.5;
      roof.castShadow = true;
      bodyGroup.add(roof);

      const roofTopY = chassisY + lowerH + glassH + roofH;

      if (variant === 'ev-white') {
        // Smooth sculpted Olectra battery/AC hump ("PURE ELECTRIC")
        const pod = new THREE.Mesh(
          createOlectraRoofPodGeo(width * 0.86, length * 0.54),
          bodyMat
        );
        pod.position.set(0, roofTopY + 0.22, 0.42);
        pod.castShadow = true;
        bodyGroup.add(pod);

        const pureTex = makeTextTexture(256, 64, (ctx, w, h) => {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#0f766e';
          ctx.font = 'bold 30px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PURE ELECTRIC', w / 2, 42);
        });
        const pureMat = new THREE.MeshBasicMaterial({ map: pureTex });
        for (const side of [-1, 1]) {
          const label = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), pureMat);
          label.rotation.y = side * (Math.PI / 2);
          label.position.set(side * (width * 0.43 + 0.015), roofTopY + 0.2, 0.42);
          bodyGroup.add(label);
        }
      } else {
        // Low-profile roof vents on Green / Blue buses
        for (const vz of [-1.2, 1.0]) {
          const vent = new THREE.Mesh(
            createRoundedExtrudeBox(width * 0.52, 0.12, 0.8, 0.03, 2),
            bodyMat
          );
          vent.position.set(0, roofTopY + 0.05, vz);
          bodyGroup.add(vent);
        }
      }

      // 5. Front Fascia (matching each real PMPML photo!)
      // Front black windshield frame & wipers
      const windshieldFrame = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.94, glassH + 0.1, 0.08),
        darkTrimMat
      );
      windshieldFrame.position.set(0, chassisY + lowerH + glassH * 0.46, frontZ + 0.01);
      bodyGroup.add(windshieldFrame);

      const windshieldGlass = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.86, glassH * 0.84, 0.05),
        glassMat
      );
      windshieldGlass.position.set(0, chassisY + lowerH + glassH * 0.5, frontZ + 0.035);
      bodyGroup.add(windshieldGlass);

      // Wiper blades
      for (const wx of [-0.3, 0.3]) {
        const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), darkTrimMat);
        wiper.rotation.z = 0.35;
        wiper.position.set(wx, chassisY + lowerH + 0.14, frontZ + 0.07);
        bodyGroup.add(wiper);
      }

      if (variant === 'ev-white') {
        // "PMPML" white text on black cowl under windshield
        const pmpmlTex = makeTextTexture(256, 64, (ctx, w, h) => {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 42px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PMPML', w / 2, 46);
        });
        const cowl = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 0.24),
          new THREE.MeshBasicMaterial({ map: pmpmlTex })
        );
        cowl.position.set(0, chassisY + lowerH - 0.02, frontZ + 0.06);
        bodyGroup.add(cowl);

        // Slanted black diagonal 3-lamp headlight clusters
        for (const side of [-1, 1]) {
          const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 0.06), darkTrimMat);
          pod.rotation.z = side * 0.42;
          pod.position.set(side * (width * 0.35), chassisY + 0.36, frontZ + 0.02);
          bodyGroup.add(pod);

          for (let k = -1; k <= 1; k++) {
            const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 8), headlightMat);
            lamp.rotation.x = Math.PI / 2;
            lamp.position.set(
              side * (width * 0.35 - k * 0.06),
              chassisY + 0.36 + k * 0.14,
              frontZ + 0.04
            );
            bodyGroup.add(lamp);
          }
        }

        // Green EV license plate
        const evPlate = makePlateMesh('#16a34a', '#ffffff', 'MH 12', 'EV 7840');
        evPlate.position.set(0, chassisY + 0.18, frontZ + 0.025);
        bodyGroup.add(evPlate);
      } else if (variant === 'blue') {
        // Blue bus: Red route badge "190" in upper windshield
        const routeTex = makeTextTexture(128, 64, (ctx, w, h) => {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 38px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('190', w / 2, 46);
        });
        const badge = new THREE.Mesh(
          new THREE.PlaneGeometry(0.32, 0.16),
          new THREE.MeshBasicMaterial({ map: routeTex })
        );
        badge.position.set(width * 0.25, chassisY + lowerH + glassH - 0.1, frontZ + 0.065);
        bodyGroup.add(badge);

        // Large black slatted front grille
        const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.36, 0.06), darkTrimMat);
        grille.position.set(0, chassisY + 0.48, frontZ + 0.015);
        bodyGroup.add(grille);

        // Round headlights in black corner housings
        for (const side of [-1, 1]) {
          const housing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.06), darkTrimMat);
          housing.position.set(side * (width * 0.36), chassisY + 0.32, frontZ + 0.02);
          bodyGroup.add(housing);

          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 10), headlightMat);
          lamp.rotation.x = Math.PI / 2;
          lamp.position.set(side * (width * 0.36), chassisY + 0.32, frontZ + 0.045);
          bodyGroup.add(lamp);
        }

        // Yellow MH 12 plate
        const plate = makePlateMesh('#facc15', '#111827', 'MH 12', 'HB 1375');
        plate.position.set(0, chassisY + 0.16, frontZ + 0.025);
        bodyGroup.add(plate);
      } else {
        // Green bus: 3-bar horizontal slatted grille + dual round headlights
        const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(width * 0.5, 0.36, 0.05), darkTrimMat);
        grilleBg.position.set(0, chassisY + 0.46, frontZ + 0.015);
        bodyGroup.add(grilleBg);

        for (let s = -1; s <= 1; s++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(width * 0.46, 0.045, 0.06), bodyMat);
          slat.position.set(0, chassisY + 0.46 + s * 0.1, frontZ + 0.025);
          bodyGroup.add(slat);
        }

        // Dual round headlights in angled black pods
        for (const side of [-1, 1]) {
          const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.06), darkTrimMat);
          housing.position.set(side * (width * 0.36), chassisY + 0.36, frontZ + 0.02);
          bodyGroup.add(housing);

          for (const offset of [-0.09, 0.09]) {
            const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), headlightMat);
            lamp.rotation.x = Math.PI / 2;
            lamp.position.set(side * (width * 0.36) + offset, chassisY + 0.36, frontZ + 0.045);
            bodyGroup.add(lamp);
          }
        }

        const plate = makePlateMesh('#facc15', '#111827', 'MH 12', 'CNG 92');
        plate.position.set(0, chassisY + 0.16, frontZ + 0.025);
        bodyGroup.add(plate);
      }

      // Rear lights & bumper
      const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.24, 0.12), darkTrimMat);
      rearBumper.position.set(0, chassisY + 0.12, rearZ - 0.02);
      bodyGroup.add(rearBumper);

      const busTaillightMat = taillightMat.clone();
      for (const side of [-1, 1]) {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.05), busTaillightMat);
        tl.position.set(side * (width * 0.35), chassisY + 0.38, rearZ - 0.02);
        bodyGroup.add(tl);
      }

      // Overhanging "rabbit-ear" black side mirrors
      addSideMirrors(bodyGroup, width, chassisY, height, length);

      // Smooth 28-segment tires, chrome/alloy hubs & sculpted wheel arches
      const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 28);
      const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.3, 24);
      const hubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.32, 16);
      const archGeo = createRoundedExtrudeBox(width + 0.03, 0.52, 1.06, 0.08, 3);
      const axleZ = [length * 0.3, -length * 0.3];
      const allWheels = [];
      const frontWheels = [];

      for (let a = 0; a < axleZ.length; a++) {
        const zPos = axleZ[a];
        const arch = new THREE.Mesh(archGeo, darkTrimMat);
        arch.position.set(0, 0.46, zPos);
        bodyGroup.add(arch);

        for (const side of [-1, 1]) {
          const steerPivot = new THREE.Group();
          steerPivot.position.set(side * (width * 0.47), 0.42, zPos);
          const wheelGroup = new THREE.Group();
          const tire = new THREE.Mesh(wheelGeo, wheelMat);
          tire.rotation.z = Math.PI / 2;
          tire.castShadow = true;
          const rim = new THREE.Mesh(rimGeo, rimMat);
          rim.rotation.z = Math.PI / 2;
          const hub = new THREE.Mesh(hubGeo, chromeMat);
          hub.rotation.z = Math.PI / 2;
          wheelGroup.add(tire, rim, hub);
          steerPivot.add(wheelGroup);
          group.add(steerPivot);
          allWheels.push(wheelGroup);
          if (a === 0) frontWheels.push(steerPivot);
        }
      }

      // Interior driver cockpit (visible only in FPP Driver view)
      const cockpitGroup = new THREE.Group();
      cockpitGroup.visible = false;
      bodyGroup.add(cockpitGroup);

      const dash = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.34, 0.45), darkTrimMat);
      dash.position.set(0, chassisY + lowerH + 0.08, frontZ - 0.32);
      cockpitGroup.add(dash);

      const steeringWheel = new THREE.Group();
      steeringWheel.position.set(-0.46, chassisY + lowerH + 0.3, frontZ - 0.48);
      steeringWheel.rotation.x = -0.45;
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24), darkTrimMat);
      const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.02), darkTrimMat);
      const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.02), darkTrimMat);
      spokeV.position.y = -0.08;
      steeringWheel.add(wheelRim, spokeH, spokeV);
      cockpitGroup.add(steeringWheel);

      return {
        group,
        bodyGroup,
        allWheels,
        frontWheels,
        taillightMat: busTaillightMat,
        cockpitGroup,
        steeringWheel,
        frontZ,
        exteriorOcclude: [windowBelt, windshieldFrame, windshieldGlass]
      };
    }
