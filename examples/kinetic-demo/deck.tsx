import React from 'react'
import { Box, Camera, Deck, GlassCard, KineticText, MorphElement, Shape, Slide, Text, THEMES } from '@veyra-labs/vesp'

const theme = THEMES.obsidian

export default (
  <Deck title="Vesp: Kinetic Engine" author="Veyra Labs" theme={theme}>
    <Slide id="01-cover" title="Kinetic systems" backgroundColor="dominant" transition="zoom" duration={2000} direction="up" easing="ease-in-out">
      <Text id="cover-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 60 } }}>
        VESP / PHASE TWO
      </Text>
      <KineticText id="cover-title" role="title" x={128} y={248} width={1120} height={280} fontSize={64} color="ink"
        mode="word" spring="snappy" delay={120} stagger={100}>
        Kinetic systems
      </KineticText>
      <Text id="cover-body" role="body" x={128} y={560} width={880} height={192} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 520, distance: 48 } }}>
        Camera, springs, and glass. One contract.
      </Text>
      <GlassCard id="cover-orb" shape="ellipse" x={1408} y={248} width={320} height={320} fill="accent" blur={24} opacity={0.4} background
        motion={{ entrance: { effect: 'zoom', delay: 180, duration: 900 }, ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />
      <Text id="cover-credit" role="data-label" x={1328} y={736} width={352} height={112} fontSize={24} color="muted" valign="top"
        text={'VEYRA LABS\nDESIGN ENGINES'} motion={{ entrance: { effect: 'fade', delay: 900 } }} />
    </Slide>

    <Slide id="02-camera" title="A closer look" backgroundColor="dominant" transition="zoom" duration={2000} direction="right" easing="ease-in-out">
      <Camera x={640} y={420} zoom={1.35} rotate={3} />
      <Text id="camera-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 60 } }}>
        CAMERA / VIRTUAL
      </Text>
      <Text id="camera-title" role="title" x={128} y={208} width={880} height={224} fontSize={52} color="ink"
        motion={{ entrance: { effect: 'words', delay: 140, stagger: 90 } }}>
        A closer look
      </Text>
      <Text id="camera-body" role="body" x={128} y={456} width={760} height={200} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 480, distance: 48 } }}>
        Pan, zoom, rotate. Authored pixels only.
      </Text>
      <GlassCard id="camera-panel" shape="roundRect" radius={40} x={1120} y={224} width={672} height={592} fill="secondary" blur={28} opacity={0.35} background
        motion={{ entrance: { effect: 'scale', delay: 160, duration: 1000 } }} />
      <Shape id="camera-orbit" shape="ellipse" x={1248} y={352} width={416} height={416} fill="accent" background
        motion={{ entrance: { effect: 'zoom', delay: 320, duration: 900 }, ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />
      <Text id="camera-caption" role="data-label" x={1248} y={800} width={416} height={56} fontSize={24} color="muted" align="center"
        motion={{ entrance: { effect: 'fade', delay: 820 } }}>
        SCALE / IDENTITY
      </Text>
    </Slide>

    <Slide id="03-springs" title="Meaning over ornament" backgroundColor="dominant" transition="curtain" duration={2200} direction="right" easing="ease-in-out">
      <Text id="springs-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 60 } }}>
        PRINCIPLE / 03
      </Text>
      <Text id="springs-title" role="title" x={128} y={208} width={1504} height={112} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 120, distance: 40 } }}>
        Meaning over ornament
      </Text>
      <KineticText id="springs-quote" role="quote" x={128} y={336} width={1504} height={328} fontSize={72} color="ink"
        fontFace="Georgia" fontWeight={500} mode="char" spring="smooth" delay={220} stagger={55} distance={32}>
        Motion should clarify.
      </KineticText>
      <Box id="springs-rule" x={128} y={704} width={320} height={8} fill="accent" background
        motion={{ entrance: { effect: 'wipe', delay: 1080 } }} />
      <Text id="springs-note" role="body" x={128} y={760} width={960} height={112} fontSize={28} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 1220 } }}>
        Every move earns its place.
      </Text>
      <Shape id="springs-orb" shape="ellipse" x={1408} y={240} width={320} height={320} fill="accent" background
        motion={{ entrance: { effect: 'zoom', delay: 180, duration: 900 }, ambient: { effect: 'pulse', period: 3600, amplitude: 18 } }} />
    </Slide>

    <Slide id="04-morph" title="One object. New scale." backgroundColor="dominant" transition="morph" duration={1800} direction="left" easing="ease-in-out">
      <Text id="morph-title" role="title" x={128} y={128} width={880} height={224} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'words', delay: 100, stagger: 80 } }}>
        One object. New scale.
      </Text>
      <Text id="morph-body" role="body" x={128} y={368} width={760} height={200} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 420, distance: 48 } }}>
        Shared identity turns the cut into a reveal.
      </Text>
      <MorphElement id="morph-hero" layoutId="kinetic-hero" shape="ellipse" x={1120} y={248} width={560} height={560} fill="accent" background
        motion={{ entrance: { effect: 'scale', delay: 120, duration: 900 } }} />
      <GlassCard id="morph-glass" x={1200} y={328} width={400} height={400} fill="secondary" blur={20} opacity={0.3} background
        motion={{ entrance: { effect: 'zoom', delay: 360, duration: 900 } }} />
      <Text id="morph-caption" role="data-label" x={1200} y={736} width={432} height={64} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 700 } }}>
        MORPH / GLASS
      </Text>
    </Slide>

    <Slide id="05-dock" title="The same object, closer" backgroundColor="dominant" transition="morph" duration={1800} direction="left" easing="ease-in-out">
      <Text id="dock-title" role="title" x={512} y={144} width={1280} height={144} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 100, distance: 40 } }}>
        The same object, closer
      </Text>
      <Text id="dock-body" role="body" x={512} y={336} width={960} height={152} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 380 } }}>
        Scale changes. Identity stays legible.
      </Text>
      <MorphElement id="dock-hero" layoutId="kinetic-hero" shape="ellipse" x={128} y={360} width={256} height={256} fill="accent" background
        motion={{ ambient: { effect: 'pulse', period: 3200, amplitude: 18 } }} />
      <Text id="dock-caption" role="data-label" x={512} y={536} width={720} height={64} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 620 } }}>
        SHARED OBJECT / DOCKED
      </Text>
    </Slide>

    <Slide id="06-close" title="Make every frame count" backgroundColor="dominant" transition="reveal" duration={1800} direction="up" easing="ease-in-out">
      <KineticText id="close-title" role="title" x={128} y={256} width={1648} height={144} fontSize={56} color="ink"
        mode="line" spring="snappy" delay={100}>
        Make every frame count
      </KineticText>
      <Text id="close-body" role="body" x={128} y={448} width={1120} height={152} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 360, distance: 48 } }}>
        One contract keeps every output on brief.
      </Text>
      <Box id="close-action" x={128} y={736} width={448} height={88} fill="accent" background
        motion={{ entrance: { effect: 'wipe', delay: 520 } }} />
      <Text id="close-action-label" role="data-label" x={160} y={744} width={384} height={64} fontSize={24} color="dominant" fontWeight={650}
        motion={{ entrance: { effect: 'fade', delay: 760 } }}>
        BUILD WITH VESP
      </Text>
      <Text id="close-credit" role="data-label" x={1328} y={736} width={368} height={112} fontSize={24} color="muted" valign="top"
        text={'VEYRA LABS\nDESIGN ENGINES'} motion={{ entrance: { effect: 'fade', delay: 900 } }} />
    </Slide>
  </Deck>
)
