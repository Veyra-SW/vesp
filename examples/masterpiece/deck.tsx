import React from 'react'
import { Box, Deck, Shape, Slide, Text, THEMES } from '@veyra-labs/vesp'

const theme = THEMES.obsidian

export default (
  <Deck title="The New Language of Presentations" author="Veyra Labs" theme={theme}>
    <Slide id="01-cover" archetype="cover-editorial" title="Presentations should move" backgroundColor="dominant" transition="none" duration={1600} direction="up" easing="out-expo">
      <Text id="cover-kicker" role="data-label" x={128} y={128} width={720} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 40 } }}>
        VESP / ORIGINAL 01
      </Text>
      <Text id="cover-title" role="title" x={128} y={248} width={1120} height={320} fontSize={64} color="ink" fontWeight={650} motion={{ entrance: { effect: 'words', delay: 100, stagger: 90, duration: 720 } }}>
        Presentations should move
      </Text>
      <Text id="cover-body" role="body" x={128} y={600} width={880} height={192} fontSize={30} color="muted" motion={{ entrance: { effect: 'rise', delay: 440 } }}>
        A new standard for decks that inform, persuade, and stay with people.
      </Text>
      <Shape id="cover-orbit" shape="ellipse" x={1408} y={248} width={320} height={320} fill="accent" background motion={{ entrance: { effect: 'zoom', delay: 160 }, ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />
      <Shape id="cover-core" shape="ellipse" x={1480} y={320} width={96} height={96} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 340 } }} />
      <Box id="cover-rail" x={1296} y={736} width={400} height={8} fill="accent" background motion={{ entrance: { effect: 'wipe', delay: 620 } }} />
      <Text id="cover-credit" role="data-label" x={1328} y={760} width={352} height={112} fontSize={24} color="muted" valign="top" text={'VEYRA LABS\nDESIGN ENGINES'} motion={{ entrance: { effect: 'fade', delay: 780 } }} />
    </Slide>

    <Slide id="02-problem" archetype="kinetic-statement" title="The problem with fades" backgroundColor="dominant" transition="curtain" duration={1900} direction="right" easing="out-expo">
      <Text id="problem-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 40 } }}>
        CONTEXT / 02
      </Text>
      <Text id="problem-title" role="title" x={128} y={208} width={1504} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 80 } }}>
        The problem with fades
      </Text>
      <Text id="problem-quote" role="quote" x={128} y={336} width={1504} height={288} fontSize={64} color="ink" fontFace="Georgia" fontWeight={500} motion={{ entrance: { effect: 'words', delay: 200, stagger: 100, duration: 780 } }}>
        A deck that only fades is barely a story.
      </Text>
      <Box id="problem-rule" x={128} y={704} width={320} height={8} fill="accent" background motion={{ entrance: { effect: 'wipe', delay: 920 } }} />
      <Text id="problem-note" role="body" x={128} y={760} width={960} height={128} fontSize={28} color="muted" motion={{ entrance: { effect: 'rise', delay: 1040 } }}>
        The old default asks too much of the room.
      </Text>
      <Shape id="problem-orb" shape="ellipse" x={1408} y={240} width={320} height={320} fill="accent" background motion={{ entrance: { effect: 'zoom', delay: 180 }, ambient: { effect: 'pulse', period: 3600, amplitude: 20 } }} />
    </Slide>

    <Slide id="03-zoom" archetype="morph-zoom-reveal" title="One object. New meaning." backgroundColor="dominant" transition="zoom" duration={1500} direction="right" easing="out-expo">
      <Text id="zoom-title" role="title" x={128} y={128} width={880} height={224} fontSize={48} color="ink" motion={{ entrance: { effect: 'words', delay: 100, stagger: 80 } }}>
        One object. New meaning.
      </Text>
      <Text id="zoom-body" role="body" x={128} y={368} width={760} height={200} fontSize={30} color="muted" motion={{ entrance: { effect: 'rise', delay: 360 } }}>
        A shared identity turns a cut into a decision.
      </Text>
      <Shape id="signal-core" morphId="signal-core" shape="ellipse" x={1120} y={248} width={560} height={560} fill="accent" background motion={{ entrance: { effect: 'scale', delay: 120, duration: 900 } }} />
      <Box id="zoom-frame" x={1200} y={328} width={400} height={400} fill="secondary" shape="roundRect" radius={32} background motion={{ entrance: { effect: 'zoom', delay: 320 } }} />
      <Text id="zoom-caption" role="data-label" x={1200} y={736} width={432} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 540 } }}>
        SHARED ID / MORPH
      </Text>
    </Slide>

    <Slide id="04-dock" archetype="morph-zoom-reveal" title="The same signal, in context" backgroundColor="dominant" transition="morph" duration={1500} direction="left" easing="out-expo">
      <Text id="dock-title" role="title" x={256} y={144} width={1568} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 80 } }}>
        The same signal, in context
      </Text>
      <Text id="dock-body" role="body" x={512} y={336} width={960} height={152} fontSize={30} color="muted" motion={{ entrance: { effect: 'fade', delay: 260 } }}>
        Scale changes. Identity stays legible.
      </Text>
      <Shape id="signal-core" morphId="signal-core" shape="ellipse" x={128} y={360} width={256} height={256} fill="accent" background motion={{ ambient: { effect: 'pulse', period: 3200, amplitude: 18 } }} />
      <Text id="dock-caption" role="data-label" x={512} y={536} width={720} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 420 } }}>
        SAME OBJECT / NEW ROLE
      </Text>
    </Slide>

    <Slide id="05-proof" archetype="bento-kpi-grid" title="Proof in four numbers" backgroundColor="dominant" transition="rise" duration={1400} easing="out-quint">
      <Text id="proof-title" role="title" x={128} y={120} width={1600} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 40 } }}>
        Proof in four numbers
      </Text>
      <Box id="proof-feature-panel" x={128} y={288} width={800} height={624} fill="secondary" stroke="muted" lineWidth={0.5} background motion={{ entrance: { effect: 'fade', delay: 80 } }} />
      <Box id="proof-top-panel" x={960} y={288} width={832} height={288} fill="secondary" stroke="muted" lineWidth={0.5} background motion={{ entrance: { effect: 'fade', delay: 180 } }} />
      <Box id="proof-bottom-panel" x={960} y={608} width={832} height={304} fill="secondary" stroke="muted" lineWidth={0.5} background motion={{ entrance: { effect: 'fade', delay: 280 } }} />
      <Text id="proof-feature-value" role="data-label" x={192} y={352} width={480} height={192} fontSize={84} color="accent" fontWeight={650} tabularNumbers motion={{ entrance: { effect: 'pop', delay: 240, duration: 760 }, emphasis: { effect: 'pulse', delay: 900, duration: 480, start: 'after-previous' } }}>
        16
      </Text>
      <Text id="proof-feature-label" role="body" x={192} y={568} width={640} height={144} fontSize={30} color="ink" motion={{ entrance: { effect: 'rise', delay: 400 } }}>
        Transitions, from morph to glitch
      </Text>
      <Text id="proof-feature-note" role="data-label" x={192} y={800} width={480} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 520 } }}>
        DESIGN LIBRARY
      </Text>
      <Text id="proof-top-value" role="data-label" x={1024} y={320} width={384} height={128} fontSize={56} color="accent" fontWeight={650} tabularNumbers motion={{ entrance: { effect: 'pop', delay: 320 } }}>
        19
      </Text>
      <Text id="proof-top-label" role="body" x={1024} y={464} width={656} height={112} fontSize={26} color="ink" motion={{ entrance: { effect: 'rise', delay: 440 } }}>
        Entrances, including kinetic type
      </Text>
      <Text id="proof-bottom-value" role="data-label" x={1024} y={640} width={384} height={128} fontSize={56} color="accent" fontWeight={650} tabularNumbers motion={{ entrance: { effect: 'pop', delay: 400 } }}>
        12
      </Text>
      <Text id="proof-bottom-label" role="body" x={1024} y={768} width={656} height={112} fontSize={26} color="ink" motion={{ entrance: { effect: 'rise', delay: 520 } }}>
        Motion-native slide patterns
      </Text>
    </Slide>

    <Slide id="06-route" archetype="timeline-glide" title="From brief to frame" backgroundColor="dominant" transition="morph" duration={1700} direction="right" easing="out-expo">
      <Text id="route-title" role="title" x={128} y={120} width={1600} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 40 } }}>
        From brief to frame
      </Text>
      <Text id="route-intro" role="body" x={128} y={264} width={1280} height={88} fontSize={26} color="muted" motion={{ entrance: { effect: 'fade', delay: 200 } }}>
        One source carries every decision to delivery.
      </Text>
      <Box id="route-rail" morphId="route-rail" x={296} y={560} width={1152} height={16} fill="secondary" background motion={{ entrance: { effect: 'wipe', delay: 120 } }} />
      <Shape id="route-1" morphId="route-1" shape="ellipse" x={256} y={528} width={80} height={80} fill="accent" background motion={{ entrance: { effect: 'pop', delay: 240 } }} />
      <Shape id="route-2" morphId="route-2" shape="ellipse" x={640} y={528} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 360 } }} />
      <Shape id="route-3" morphId="route-3" shape="ellipse" x={1024} y={528} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 480 } }} />
      <Shape id="route-4" morphId="route-4" shape="ellipse" x={1408} y={528} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 600 } }} />
      <Shape id="route-tracer" shape="ellipse" x={264} y={456} width={24} height={24} fill="accent" motion={{ entrance: { effect: 'fade', delay: 220 }, path: { keyframes: [{ at: 0, x: 0 }, { at: 1, x: 1152 }], period: 1200, start: 'after-previous' }, exit: { effect: 'fly-out', direction: 'right', delay: 1380, duration: 280, start: 'after-previous' } }} />
      <Text id="route-step-1" role="body" x={136} y={664} width={320} height={72} fontSize={26} color="ink" align="center" motion={{ entrance: { effect: 'rise', delay: 360 } }}>Specify</Text>
      <Text id="route-step-2" role="body" x={520} y={664} width={320} height={72} fontSize={26} color="ink" align="center" motion={{ entrance: { effect: 'rise', delay: 480 } }}>Compose</Text>
      <Text id="route-step-3" role="body" x={904} y={664} width={320} height={72} fontSize={26} color="ink" align="center" motion={{ entrance: { effect: 'rise', delay: 600 } }}>Validate</Text>
      <Text id="route-step-4" role="body" x={1288} y={664} width={320} height={72} fontSize={26} color="ink" align="center" motion={{ entrance: { effect: 'rise', delay: 720 } }}>Deliver</Text>
      <Text id="route-index-1" role="data-label" x={248} y={792} width={96} height={56} fontSize={24} color="muted" align="center" motion={{ entrance: { effect: 'fade', delay: 480 } }}>01</Text>
      <Text id="route-index-2" role="data-label" x={632} y={792} width={96} height={56} fontSize={24} color="muted" align="center" motion={{ entrance: { effect: 'fade', delay: 600 } }}>02</Text>
      <Text id="route-index-3" role="data-label" x={1016} y={792} width={96} height={56} fontSize={24} color="muted" align="center" motion={{ entrance: { effect: 'fade', delay: 720 } }}>03</Text>
      <Text id="route-index-4" role="data-label" x={1400} y={792} width={96} height={56} fontSize={24} color="muted" align="center" motion={{ entrance: { effect: 'fade', delay: 840 } }}>04</Text>
    </Slide>

    <Slide id="07-route-intact" archetype="timeline-glide" title="The route stays intact" backgroundColor="dominant" transition="morph" duration={1700} direction="right" easing="out-expo">
      <Text id="intact-title" role="title" x={128} y={128} width={1600} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 40 } }}>
        The route stays intact
      </Text>
      <Text id="intact-intro" role="body" x={128} y={272} width={1280} height={88} fontSize={26} color="muted" motion={{ entrance: { effect: 'fade', delay: 200 } }}>
        The same markers carry their identity forward.
      </Text>
      <Box id="intact-left-panel" x={192} y={304} width={720} height={624} fill="secondary" background motion={{ entrance: { effect: 'fade', delay: 80 } }} />
      <Box id="intact-right-panel" x={960} y={304} width={832} height={624} fill="dominant" stroke="accent" lineWidth={1} background motion={{ entrance: { effect: 'wipe', delay: 220 } }} />
      <Text id="intact-left-head" role="data-label" x={240} y={360} width={624} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 260 } }}>BEFORE</Text>
      <Text id="intact-right-head" role="data-label" x={1008} y={360} width={720} height={56} fontSize={24} color="accent" motion={{ entrance: { effect: 'fade', delay: 360 } }}>AFTER</Text>
      <Box id="route-rail" morphId="route-rail" x={112} y={472} width={16} height={336} fill="secondary" background motion={{ entrance: { effect: 'wipe', delay: 160 } }} />
      <Shape id="route-1" morphId="route-1" shape="ellipse" x={80} y={432} width={80} height={80} fill="accent" background motion={{ entrance: { effect: 'pop', delay: 240 } }} />
      <Shape id="route-2" morphId="route-2" shape="ellipse" x={80} y={544} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 360 } }} />
      <Shape id="route-3" morphId="route-3" shape="ellipse" x={80} y={656} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 480 } }} />
      <Shape id="route-4" morphId="route-4" shape="ellipse" x={80} y={768} width={80} height={80} fill="secondary" background motion={{ entrance: { effect: 'pop', delay: 600 } }} />
      <Text id="intact-left-1" role="data-label" x={240} y={432} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 320, distance: 32 } }}>Shared object</Text>
      <Text id="intact-right-1" role="data-label" x={1008} y={432} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 420, distance: 32 } }}>Stable on every screen</Text>
      <Text id="intact-left-2" role="data-label" x={240} y={544} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 420, distance: 32 } }}>Shared clock</Text>
      <Text id="intact-right-2" role="data-label" x={1008} y={544} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 520, distance: 32 } }}>Deterministic frames</Text>
      <Text id="intact-left-3" role="data-label" x={240} y={656} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 520, distance: 32 } }}>Shared rules</Text>
      <Text id="intact-right-3" role="data-label" x={1008} y={656} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 620, distance: 32 } }}>Checked before export</Text>
      <Text id="intact-left-4" role="data-label" x={240} y={768} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 620, distance: 32 } }}>Shared output</Text>
      <Text id="intact-right-4" role="data-label" x={1008} y={768} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 720, distance: 32 } }}>Editable and animated</Text>
    </Slide>

    <Slide id="08-depth" archetype="parallax-orbit" title="Depth without noise" backgroundColor="dominant" transition="depth" duration={1600} direction="right" easing="out-expo">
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

    <Slide id="09-principle" archetype="kinetic-statement" title="Motion should clarify" backgroundColor="dominant" transition="curtain" duration={1900} direction="right" easing="out-expo">
      <Text id="principle-kicker" role="data-label" x={128} y={128} width={560} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 40 } }}>
        PRINCIPLE / 03
      </Text>
      <Text id="principle-title" role="title" x={128} y={208} width={1504} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 80 } }}>
        Motion should clarify
      </Text>
      <Text id="principle-quote" role="quote" x={128} y={336} width={1504} height={304} fontSize={72} color="ink" fontFace="Georgia" fontWeight={500} motion={{ entrance: { effect: 'words', delay: 200, stagger: 120, duration: 760 } }}>
        Motion should clarify, not decorate.
      </Text>
      <Box id="principle-rule" x={128} y={704} width={320} height={8} fill="accent" background motion={{ entrance: { effect: 'wipe', delay: 900 } }} />
      <Text id="principle-note" role="body" x={128} y={752} width={960} height={128} fontSize={28} color="muted" text={'Every move earns its place.\nNothing moves without a reason.'} motion={{ entrance: { effect: 'rise', delay: 700, duration: 500, stagger: 300, easing: 'out-quint', start: 'after-previous' }, byParagraph: true }} />
      <Shape id="principle-orb" shape="ellipse" x={1408} y={240} width={320} height={320} fill="accent" background motion={{ ambient: { effect: 'pulse', period: 3600, amplitude: 20 } }} />
    </Slide>

    <Slide id="10-comparison" archetype="comparison-matrix" title="Manual or engineered?" backgroundColor="dominant" transition="curtain" duration={1500} direction="right" easing="out-expo">
      <Text id="matrix-title" role="title" x={128} y={128} width={1600} height={112} fontSize={48} color="ink" motion={{ entrance: { effect: 'rise', delay: 40 } }}>
        Manual or engineered?
      </Text>
      <Box id="matrix-trigger" x={192} y={248} width={496} height={48} fill="accent" background motion={{ entrance: { effect: 'fade', delay: 160 } }} />
      <Text id="matrix-trigger-label" role="data-label" x={208} y={256} width={464} height={56} fontSize={24} color="dominant" fontWeight={650} text="CLICK TO REVEAL" motion={{ entrance: { effect: 'fade', delay: 220 } }} />
      <Box id="matrix-left-panel" x={192} y={304} width={720} height={624} fill="secondary" background motion={{ entrance: { effect: 'fade', delay: 80 } }} />
      <Box id="matrix-right-panel" x={960} y={304} width={832} height={624} fill="dominant" stroke="accent" lineWidth={1} background motion={{ entrance: { effect: 'wipe', delay: 220 } }} />
      <Text id="matrix-left-head" role="data-label" x={240} y={336} width={624} height={56} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 260 } }}>MANUAL LAYOUT</Text>
      <Text id="matrix-right-head" role="data-label" x={1008} y={336} width={720} height={56} fontSize={24} color="accent" motion={{ entrance: { effect: 'fade', delay: 360 } }}>VESP ENGINE</Text>
      <Text id="matrix-left-1" role="data-label" x={240} y={432} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 320, distance: 32 } }}>Unchecked coordinates</Text>
      <Text id="matrix-right-1" role="data-label" x={1008} y={432} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 420, distance: 32 } }}>Checked 1920 px geometry</Text>
      <Text id="matrix-left-2" role="data-label" x={240} y={544} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 420, distance: 32 } }}>Repeated slide names</Text>
      <Text id="matrix-right-2" role="data-label" x={1008} y={544} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 520, distance: 32 } }}>Stable morph identities</Text>
      <Text id="matrix-left-3" role="data-label" x={240} y={656} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 520, distance: 32 } }}>Preview drifts</Text>
      <Text id="matrix-right-3" role="data-label" x={1008} y={656} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 620, distance: 32 } }}>Seek-safe frames</Text>
      <Text id="matrix-left-4" role="data-label" x={240} y={768} width={624} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-left', delay: 620, distance: 32 } }}>Fades by default</Text>
      <Text id="matrix-right-4" role="data-label" x={1008} y={768} width={720} height={72} fontSize={26} color="ink" motion={{ entrance: { effect: 'slide-right', delay: 720, distance: 32 }, emphasis: { effect: 'pulse', delay: 980, duration: 460, trigger: 'matrix-trigger' } }}>Motion with intent</Text>
    </Slide>

    <Slide id="11-promise" archetype="quote-monument" title="A promise worth keeping" backgroundColor="secondary" transition="fade" duration={2000} easing="out-quint">
      <Text id="promise-title" role="title" x={128} y={128} width={1600} height={112} fontSize={48} color="muted" motion={{ entrance: { effect: 'fade', delay: 60 } }}>
        A promise worth keeping
      </Text>
      <Text id="promise-mark" role="data-label" x={128} y={288} width={88} height={128} fontSize={60} color="accent" fontFace="Georgia" motion={{ entrance: { effect: 'zoom', delay: 120 } }}>“</Text>
      <Text id="promise-quote" role="quote" x={256} y={288} width={1424} height={336} fontSize={60} color="ink" fontFace="Georgia" fontWeight={500} motion={{ entrance: { effect: 'words', delay: 180, stagger: 100, duration: 820 } }}>
        A deck should travel from intent to impact.
      </Text>
      <Box id="promise-rule" x={256} y={712} width={256} height={8} fill="accent" background motion={{ entrance: { effect: 'wipe', delay: 760 } }} />
      <Text id="promise-credit" role="data-label" x={256} y={768} width={720} height={64} fontSize={24} color="muted" motion={{ entrance: { effect: 'fade', delay: 900 } }}>
        VEYRA / DESIGN PRINCIPLE
      </Text>
    </Slide>

    <Slide id="12-close" archetype="closing-lockup" title="Make every frame count" backgroundColor="dominant" transition="reveal" duration={1600} direction="up" easing="out-expo">
      <Text id="close-title" role="title" x={128} y={256} width={1648} height={144} fontSize={56} color="ink" fontWeight={650} motion={{ entrance: { effect: 'words', delay: 80, stagger: 80 } }}>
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
