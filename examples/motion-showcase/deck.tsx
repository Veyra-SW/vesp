import React from 'react'
import { Box, Deck, Shape, Slide, Text, THEMES } from '@veyra-labs/vesp'

const theme = THEMES.obsidian

export default (
  <Deck title="Vesp: Motion Showcase" author="Veyra Labs" theme={theme}>
    <Slide id="01-cover" title="Motion with intent" backgroundColor="dominant" transition="none" duration={1500} direction="up" easing="out-expo">
      <Text id="cover-kicker" role="data-label" x={128} y={128} width={640} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 40 } }}>
        VESP / MOTION SHOWCASE
      </Text>
      <Text id="cover-title" role="title" x={128} y={248} width={1120} height={280} fontSize={64} color="ink" motion={{ entrance: { effect: 'words', delay: 100, stagger: 90 } }}>
        Motion with intent
      </Text>
      <Text id="cover-body" role="body" x={128} y={560} width={880} height={192} fontSize={30} color="muted" motion={{ entrance: { effect: 'rise', delay: 420 } }}>
        A showcase of cinematic transitions and deterministic builds.
      </Text>
      <Shape id="cover-orbit" shape="ellipse" x={1408} y={248} width={320} height={320} fill="accent" background motion={{ entrance: { effect: 'zoom', delay: 160 }, ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />
      <Text id="cover-credit" role="data-label" x={1328} y={736} width={352} height={112} fontSize={24} color="muted" valign="top" text={'VEYRA LABS\nDESIGN ENGINES'} motion={{ entrance: { effect: 'fade', delay: 760 } }} />
    </Slide>

    <Slide id="02-cinematic" title="Ten times clearer" backgroundColor="dominant" transition="zoom" duration={1600} direction="right" easing="out-expo">
      <Text id="cinema-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 60 } }}>
        VEYRA / CINEMATIC
      </Text>
      <Text id="cinema-figure" role="data-label" x={128} y={248} width={720} height={320} fontSize={96} color="accent" fontWeight={650} tabularNumbers motion={{ entrance: { effect: 'zoom', delay: 120, duration: 900 } }}>
        10x
      </Text>
      <Text id="cinema-title" role="title" x={128} y={592} width={880} height={224} fontSize={52} color="ink" motion={{ entrance: { effect: 'words', delay: 340, stagger: 90 } }}>
        Ten times clearer
      </Text>
      <Text id="cinema-body" role="body" x={128} y={824} width={880} height={120} fontSize={28} color="muted" motion={{ entrance: { effect: 'rise', delay: 620 } }}>
        One object, one idea, one unmistakable frame.
      </Text>
      <Box id="cinema-hero" x={1120} y={224} width={672} height={592} fill="secondary" shape="roundRect" radius={40} background motion={{ entrance: { effect: 'scale', delay: 100, duration: 900 } }} />
      <Shape id="cinema-orbit" shape="ellipse" x={1248} y={352} width={416} height={416} fill="accent" background motion={{ ambient: { effect: 'orbit', period: 4800, amplitude: 24 } }} />
      <Text id="cinema-caption" role="data-label" x={1248} y={800} width={416} height={56} fontSize={24} color="muted" align="center" motion={{ entrance: { effect: 'fade', delay: 760 } }}>
        SCALE / IDENTITY
      </Text>
    </Slide>

    <Slide id="03-zoom" title="One object. New scale." backgroundColor="dominant" transition="zoom" duration={1500} direction="right">
      <Text id="reveal-title" role="title" x={128} y={128} width={880} height={224} fontSize={48} color="ink" motion={{ entrance: { effect: 'words', delay: 100, stagger: 80 } }}>
        One object. New scale.
      </Text>
      <Text id="reveal-body" role="body" x={128} y={368} width={760} height={200} fontSize={30} color="muted" motion={{ entrance: { effect: 'rise', delay: 360 } }}>
        A shared identity turns the cut into a reveal.
      </Text>
      <Shape id="showcase-hero" morphId="showcase-hero" shape="ellipse" x={1120} y={248} width={560} height={560} fill="accent" background motion={{ entrance: { effect: 'scale', delay: 120, duration: 900 } }} />
      <Box id="reveal-frame" x={1200} y={328} width={400} height={400} fill="secondary" shape="roundRect" radius={32} background motion={{ entrance: { effect: 'zoom', delay: 320 } }} />
      <Text id="reveal-caption" role="data-label" x={1200} y={736} width={432} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 520 } }}>
        MORPH / SHARED ID
      </Text>
    </Slide>

    <Slide id="04-dock" title="The same object, closer" backgroundColor="dominant" transition="morph" duration={1400} direction="left">
      <Text id="dock-title" role="title" x={512} y={144} width={1280} height={144} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 80 } }}>
        The same object, closer
      </Text>
      <Text id="dock-body" role="body" x={512} y={336} width={960} height={152} fontSize={30} color="muted" motion={{ entrance: { effect: 'fade', delay: 260 } }}>
        Scale changes. Identity stays legible.
      </Text>
      <Shape id="showcase-hero" morphId="showcase-hero" shape="ellipse" x={128} y={360} width={256} height={256} fill="accent" background motion={{ ambient: { effect: 'pulse', period: 3200, amplitude: 18 } }} />
      <Text id="dock-caption" role="data-label" x={512} y={536} width={720} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 420 } }}>
        SHARED OBJECT / DOCKED
      </Text>
    </Slide>

    <Slide id="05-kinetic" title="Motion with meaning" backgroundColor="dominant" transition="curtain" duration={1900} direction="right" easing="out-expo">
      <Text id="kinetic-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 40 } }}>
        PRINCIPLE / 03
      </Text>
      <Text id="kinetic-title" role="title" x={128} y={208} width={1504} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 80 } }}>
        Motion with meaning
      </Text>
      <Text id="kinetic-quote" role="quote" x={128} y={336} width={1504} height={304} fontSize={72} color="ink" fontFace="Georgia" fontWeight={500} motion={{ entrance: { effect: 'words', delay: 200, stagger: 120, duration: 760 } }}>
        Motion should clarify, not decorate.
      </Text>
      <Box id="kinetic-rule" x={128} y={704} width={320} height={8} fill="accent" background motion={{ entrance: { effect: 'wipe', delay: 900 } }} />
      <Text id="kinetic-note" role="body" x={128} y={760} width={960} height={112} fontSize={28} color="muted" motion={{ entrance: { effect: 'rise', delay: 1020 } }}>
        Every move earns its place.
      </Text>
      <Shape id="kinetic-orb" shape="ellipse" x={1408} y={240} width={320} height={320} fill="accent" background motion={{ ambient: { effect: 'pulse', period: 3600, amplitude: 20 } }} />
    </Slide>

    <Slide id="06-depth" title="Depth without noise" backgroundColor="dominant" transition="depth" duration={1500} direction="right">
      <Text id="depth-title" role="title" x={128} y={128} width={1104} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'words', delay: 60, stagger: 80 } }}>
        Depth without noise
      </Text>
      <Text id="depth-body" role="body" x={128} y={280} width={880} height={128} fontSize={28} color="muted" motion={{ entrance: { effect: 'rise', delay: 280 } }}>
        Three rings, three speeds, one calm field.
      </Text>
      <Text id="depth-label" role="data-label" x={128} y={792} width={800} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 520 } }}>
        PARALLAX / DEPTH
      </Text>
      <Shape id="depth-outer" shape="ellipse" x={1040} y={224} width={640} height={640} fill="secondary" background motion={{ entrance: { effect: 'scale', delay: 100, duration: 900 }, ambient: { effect: 'spin', period: 16000, amplitude: 24 } }} />
      <Shape id="depth-middle" shape="ellipse" x={1136} y={320} width={448} height={448} fill="accent" background motion={{ ambient: { effect: 'float', period: 3200, amplitude: 24 } }} />
      <Shape id="depth-inner" shape="ellipse" x={1232} y={416} width={256} height={256} fill="dominant" background motion={{ path: { keyframes: [{ at: 0, x: -16 }, { at: 0.5, x: 16 }, { at: 1, x: -16 }], repeat: true, period: 5200 } }} />
    </Slide>

    <Slide id="07-build" title="Three steps, in order" backgroundColor="dominant" transition="push" duration={1600} direction="right">
      <Text id="build-title" role="title" x={128} y={128} width={1504} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 40 } }}>
        Three steps, in order
      </Text>
      <Box id="build-rail" x={160} y={304} width={16} height={608} fill="secondary" background motion={{ entrance: { effect: 'wipe', delay: 80 } }} />
      <Shape id="build-dot-1" shape="ellipse" x={128} y={320} width={80} height={80} fill="accent" background motion={{ entrance: { effect: 'pop', delay: 180 } }} />
      <Text id="build-step-1" role="body" x={256} y={328} width={1216} height={96} fontSize={30} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 260, distance: 48 } }}>
        Specify the contract
      </Text>
      <Shape id="build-dot-2" shape="ellipse" x={128} y={520} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 400 } }} />
      <Text id="build-step-2" role="body" x={256} y={528} width={1216} height={96} fontSize={30} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 480, distance: 48 } }}>
        Compose the blocks
      </Text>
      <Shape id="build-dot-3" shape="ellipse" x={128} y={720} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 620 } }} />
      <Text id="build-step-3" role="body" x={256} y={728} width={1216} height={96} fontSize={30} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 700, distance: 48 } }}>
        Validate every frame
      </Text>
    </Slide>

    <Slide id="08-close" title="Make every frame count" backgroundColor="dominant" transition="reveal" duration={1600} direction="up" easing="out-expo">
      <Text id="close-title" role="title" x={128} y={256} width={1648} height={144} fontSize={56} color="ink" motion={{ entrance: { effect: 'words', delay: 80, stagger: 80 } }}>
        Make every frame count
      </Text>
      <Text id="close-body" role="body" x={128} y={448} width={1120} height={152} fontSize={30} color="muted" motion={{ entrance: { effect: 'rise', delay: 380 } }}>
        One contract keeps every output on brief.
      </Text>
      <Box id="close-action" x={128} y={736} width={448} height={88} fill="accent" background motion={{ entrance: { effect: 'wipe', delay: 520 } }} />
      <Text id="close-action-label" role="data-label" x={160} y={744} width={384} height={64} fontSize={24} color="dominant" fontWeight={650} motion={{ entrance: { effect: 'fade', delay: 700 } }}>
        BUILD WITH VESP
      </Text>
      <Text id="close-lockup" role="data-label" x={1328} y={736} width={368} height={112} fontSize={24} color="muted" valign="top" text={'VEYRA LABS\nDESIGN ENGINES'} motion={{ entrance: { effect: 'fade', delay: 820 } }} />
    </Slide>
  </Deck>
)
