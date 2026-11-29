import React from 'react'
import { Box, Deck, Shape, Slide, Text, THEMES } from '@veyra-labs/vesp'

const theme = THEMES.obsidian

export default (
  <Deck title="Veyra: Deterministic Design Engines" author="Veyra Labs" theme={theme}>

    {/* 01 COVER — dissolve in, kinetic word build, floating accent orbit */}
    <Slide id="01-cover" archetype="cover-editorial" title="Design systems in motion"
      backgroundColor="dominant" transition="dissolve" duration={1600} direction="up" easing="out-expo">
      <Text id="cover-kicker" role="data-label"
        x={128} y={128} width={720} height={56} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 60, duration: 480 } }}>
        VEYRA / EDITION 01
      </Text>
      <Text id="cover-title" role="title"
        x={128} y={248} width={1120} height={320} fontSize={56} color="ink" fontWeight={650}
        text={'Design systems\nin motion'}
        motion={{ entrance: { effect: 'words', delay: 120, stagger: 90, duration: 740 } }} />
      <Text id="cover-subtitle" role="body"
        x={128} y={624} width={800} height={160} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 460, duration: 620 } }}>
        One contract. Every surface. Zero surprises.
      </Text>
      <Shape id="cover-orbit" morphId="hero-orbit" shape="ellipse"
        x={1408} y={248} width={240} height={240} fill="accent" background
        motion={{
          entrance: { effect: 'zoom', delay: 160, duration: 820 },
          ambient: { effect: 'float', period: 3600, amplitude: 20 }
        }} />
      <Shape id="cover-orbit-core" morphId="hero-core" shape="ellipse"
        x={1480} y={320} width={96} height={96} fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 340, easing: 'spring' } }} />
      <Box id="cover-rail" morphId="accent-rail" x={1296} y={704} width={400} height={8} fill="accent" background
        motion={{ entrance: { effect: 'wipe', delay: 620, duration: 500 } }} />
      <Text id="cover-credit" role="data-label"
        x={1216} y={744} width={480} height={112} fontSize={24} color="muted" valign="top"
        text={'VEYRA LABS\nDESIGN SYSTEMS'}
        motion={{ entrance: { effect: 'fade', delay: 820, duration: 480 } }} />
    </Slide>

    {/* 02 REVEAL — zoom transition, hero orbit morphs larger, card scales in */}
    <Slide id="02-reveal" archetype="morph-zoom-reveal" title="One object. New scale."
      backgroundColor="dominant" transition="zoom" duration={1500} direction="right" easing="out-expo">
      <Text id="reveal-title" role="title"
        x={128} y={120} width={880} height={224} fontSize={50} color="ink"
        text={'One object.\nNew scale.'}
        motion={{ entrance: { effect: 'words', delay: 80, stagger: 80, duration: 700 } }} />
      <Text id="reveal-copy" role="body"
        x={128} y={368} width={760} height={152} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 360, duration: 580 } }}>
        Shared identity turns a cut into a reveal.
      </Text>
      <Shape id="reveal-orbit" morphId="hero-orbit" shape="ellipse"
        x={1160} y={296} width={416} height={416} fill="accent" background
        motion={{
          entrance: { effect: 'zoom', delay: 100, duration: 920 },
          ambient: { effect: 'pulse', period: 3600, amplitude: 14 }
        }} />
      <Shape id="reveal-core" morphId="hero-core" shape="ellipse"
        x={1300} y={436} width={136} height={136} fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 280, easing: 'spring' } }} />
      <Box id="hero-card" morphId="hero-card" x={1088} y={224} width={560} height={584}
        fill="secondary" shape="roundRect" radius={32} background
        motion={{ entrance: { effect: 'scale', delay: 120, duration: 900 } }} />
      <Text id="hero-card-label" role="data-label"
        x={1184} y={736} width={368} height={56} fontSize={24} color="muted" align="center"
        motion={{ entrance: { effect: 'fade', delay: 540, duration: 400 } }}>
        MORPH / HERO
      </Text>
      <Box id="rail-persist" morphId="accent-rail" x={128} y={960} width={240} height={8} fill="accent" background
        motion={{ entrance: { effect: 'fade', delay: 700 } }} />
    </Slide>

    {/* 03 SIGNALS — morph transition carries hero-card into bento grid */}
    <Slide id="03-signals" archetype="bento-kpi-grid" title="Evidence at a glance"
      backgroundColor="dominant" transition="morph" duration={1500} direction="left" easing="out-quint">
      <Text id="signals-title" role="title"
        x={128} y={128} width={1504} height={112} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 40, duration: 560 } }}>
        Evidence at a glance
      </Text>
      <Box id="hero-card" morphId="hero-card" x={128} y={304} width={800} height={608}
        fill="secondary" stroke="muted" lineWidth={0.5} background
        motion={{ entrance: { effect: 'fade', delay: 60 } }} />
      <Box id="signals-panel-top" x={960} y={304} width={832} height={280}
        fill="secondary" stroke="muted" lineWidth={0.5} background
        motion={{ entrance: { effect: 'slide-right', delay: 160, distance: 40, duration: 620 } }} />
      <Box id="signals-panel-bottom" x={960} y={616} width={832} height={296}
        fill="secondary" stroke="muted" lineWidth={0.5} background
        motion={{ entrance: { effect: 'slide-right', delay: 260, distance: 40, duration: 620 } }} />
      <Text id="signals-main-value" role="data-label"
        x={192} y={360} width={480} height={200} fontSize={84} color="accent" fontWeight={650} tabularNumbers
        motion={{
          entrance: { effect: 'pop', delay: 240, duration: 760 },
          emphasis: { effect: 'pulse', delay: 1000, duration: 480 }
        }}>
        08
      </Text>
      <Text id="signals-main-label" role="body"
        x={192} y={584} width={640} height={144} fontSize={32} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 400, duration: 560 } }}>
        Pre-composed slide archetypes
      </Text>
      <Text id="signals-top-value" role="data-label"
        x={1024} y={328} width={320} height={136} fontSize={56} color="accent" fontWeight={650} tabularNumbers
        motion={{ entrance: { effect: 'pop', delay: 320, duration: 640 } }}>
        02
      </Text>
      <Text id="signals-top-label" role="body"
        x={1024} y={464} width={664} height={120} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 440, duration: 480 } }}>
        Native and browser outputs
      </Text>
      <Text id="signals-bottom-value" role="data-label"
        x={1024} y={640} width={320} height={136} fontSize={56} color="accent" fontWeight={650} tabularNumbers
        motion={{ entrance: { effect: 'pop', delay: 400, duration: 640 } }}>
        01
      </Text>
      <Text id="signals-bottom-label" role="body"
        x={1024} y={776} width={664} height={120} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 520, duration: 480 } }}>
        One contract, two renderers
      </Text>
    </Slide>

    {/* 04 SHOWCASE — wipe, device flips in, proof dots spring-pop stagger */}
    <Slide id="04-showcase" archetype="split-device-showcase" title="Product truth, in context"
      backgroundColor="dominant" transition="wipe" duration={1700} direction="right" easing="out-expo">
      <Text id="showcase-title" role="title"
        x={128} y={128} width={1600} height={112} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 40, duration: 540 } }}>
        Product truth, in context
      </Text>
      <Box id="device-shell" x={128} y={304} width={792} height={592}
        fill="secondary" shape="roundRect" radius={36} rotate={-2} background
        motion={{ entrance: { effect: 'flip', delay: 80, duration: 900 } }} />
      <Box id="device-screen" x={208} y={392} width={640} height={416}
        fill="dominant" shape="roundRect" radius={24} background
        motion={{ entrance: { effect: 'fade', delay: 320, duration: 480 } }} />
      <Text id="device-meta" role="data-label"
        x={264} y={440} width={528} height={64} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 440, duration: 400 } }}>
        LIVE / PREVIEW MODE
      </Text>
      <Text id="device-copy" role="body"
        x={264} y={528} width={528} height={176} fontSize={32} color="ink"
        motion={{ entrance: { effect: 'words', delay: 520, stagger: 70, duration: 600 } }}>
        The product, in its real context.
      </Text>
      <Shape id="proof-dot-1" shape="ellipse" x={1008} y={368} width={32} height={32} fill="accent" background
        motion={{ entrance: { effect: 'pop', delay: 280, easing: 'spring' } }} />
      <Text id="proof-1" role="body"
        x={1088} y={312} width={640} height={144} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 340, distance: 40, duration: 520 } }}>
        Show the whole product.
      </Text>
      <Shape id="proof-dot-2" shape="ellipse" x={1008} y={560} width={32} height={32} fill="accent" background
        motion={{ entrance: { effect: 'pop', delay: 460, easing: 'spring' } }} />
      <Text id="proof-2" role="body"
        x={1088} y={504} width={640} height={144} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 520, distance: 40, duration: 520 } }}>
        Let details explain themselves.
      </Text>
      <Shape id="proof-dot-3" shape="ellipse" x={1008} y={752} width={32} height={32} fill="accent" background
        motion={{ entrance: { effect: 'pop', delay: 640, easing: 'spring' } }} />
      <Text id="proof-3" role="body"
        x={1088} y={696} width={640} height={144} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 700, distance: 40, duration: 520 } }}>
        Keep context outside the frame.
      </Text>
    </Slide>

    {/* 05 TIMELINE — morph, rail wipes, journey dots spring-pop along it */}
    <Slide id="05-timeline" archetype="timeline-glide" title="From brief to confident delivery"
      backgroundColor="dominant" transition="morph" duration={1800} direction="right" easing="out-expo">
      <Text id="timeline-title" role="title"
        x={128} y={128} width={1600} height={112} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 40, duration: 560 } }}>
        From brief to confident delivery
      </Text>
      <Text id="timeline-intro" role="body"
        x={128} y={272} width={1280} height={88} fontSize={26} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 200, duration: 480 } }}>
        One source carries every decision to delivery.
      </Text>
      <Box id="timeline-rail" morphId="timeline-rail" x={296} y={560} width={1152} height={16}
        fill="secondary" background
        motion={{ entrance: { effect: 'wipe', delay: 120, duration: 580 } }} />
      <Shape id="journey-1" morphId="journey-1" shape="ellipse" x={256} y={528} width={80} height={80}
        fill="accent" background
        motion={{ entrance: { effect: 'pop', delay: 260, easing: 'spring' } }} />
      <Shape id="journey-2" morphId="journey-2" shape="ellipse" x={640} y={528} width={80} height={80}
        fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 380, easing: 'spring' } }} />
      <Shape id="journey-3" morphId="journey-3" shape="ellipse" x={1024} y={528} width={80} height={80}
        fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 500, easing: 'spring' } }} />
      <Shape id="journey-4" morphId="journey-4" shape="ellipse" x={1408} y={528} width={80} height={80}
        fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 620, easing: 'spring' } }} />
      <Text id="timeline-step-1" role="body"
        x={136} y={664} width={320} height={72} fontSize={28} color="ink" align="center"
        motion={{ entrance: { effect: 'rise', delay: 380, duration: 480 } }}>Contract</Text>
      <Text id="timeline-step-2" role="body"
        x={520} y={664} width={320} height={72} fontSize={28} color="ink" align="center"
        motion={{ entrance: { effect: 'rise', delay: 500, duration: 480 } }}>Blocks</Text>
      <Text id="timeline-step-3" role="body"
        x={904} y={664} width={320} height={72} fontSize={28} color="ink" align="center"
        motion={{ entrance: { effect: 'rise', delay: 620, duration: 480 } }}>Check</Text>
      <Text id="timeline-step-4" role="body"
        x={1288} y={664} width={320} height={72} fontSize={28} color="ink" align="center"
        motion={{ entrance: { effect: 'rise', delay: 740, duration: 480 } }}>Build</Text>
      <Text id="timeline-index-1" role="data-label"
        x={248} y={792} width={96} height={56} fontSize={24} color="muted" align="center"
        motion={{ entrance: { effect: 'fade', delay: 500 } }}>01</Text>
      <Text id="timeline-index-2" role="data-label"
        x={632} y={792} width={96} height={56} fontSize={24} color="muted" align="center"
        motion={{ entrance: { effect: 'fade', delay: 620 } }}>02</Text>
      <Text id="timeline-index-3" role="data-label"
        x={1016} y={792} width={96} height={56} fontSize={24} color="muted" align="center"
        motion={{ entrance: { effect: 'fade', delay: 740 } }}>03</Text>
      <Text id="timeline-index-4" role="data-label"
        x={1400} y={792} width={96} height={56} fontSize={24} color="muted" align="center"
        motion={{ entrance: { effect: 'fade', delay: 860 } }}>04</Text>
    </Slide>

    {/* 06 COMPARISON — curtain parts, columns reveal, journey dots morph into vertical column */}
    <Slide id="06-comparison" archetype="comparison-matrix" title="Same model. Better system."
      backgroundColor="dominant" transition="curtain" duration={1600} direction="right" easing="out-expo">
      <Text id="comparison-title" role="title"
        x={128} y={128} width={1600} height={112} fontSize={48} color="ink"
        motion={{ entrance: { effect: 'rise', delay: 40, duration: 540 } }}>
        Same model. Better system.
      </Text>
      <Box id="comparison-left-panel" x={192} y={304} width={720} height={624}
        fill="secondary" background
        motion={{ entrance: { effect: 'reveal', delay: 60, duration: 680 } }} />
      <Box id="comparison-right-panel" x={960} y={304} width={832} height={624}
        fill="dominant" stroke="accent" lineWidth={1} background
        motion={{ entrance: { effect: 'reveal', delay: 160, duration: 680 } }} />
      <Text id="comparison-left-head" role="data-label"
        x={240} y={336} width={624} height={56} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 280 } }}>MANUAL LAYOUT</Text>
      <Text id="comparison-right-head" role="data-label"
        x={1008} y={336} width={720} height={56} fontSize={24} color="accent"
        motion={{ entrance: { effect: 'fade', delay: 380 } }}>VESP ENGINE</Text>
      <Box id="timeline-rail" morphId="timeline-rail" x={112} y={472} width={16} height={336}
        fill="secondary" background
        motion={{ entrance: { effect: 'wipe', delay: 160 } }} />
      <Shape id="journey-1" morphId="journey-1" shape="ellipse" x={80} y={432} width={80} height={80}
        fill="accent" background
        motion={{ entrance: { effect: 'pop', delay: 260, easing: 'spring' } }} />
      <Shape id="journey-2" morphId="journey-2" shape="ellipse" x={80} y={544} width={80} height={80}
        fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 380, easing: 'spring' } }} />
      <Shape id="journey-3" morphId="journey-3" shape="ellipse" x={80} y={656} width={80} height={80}
        fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 500, easing: 'spring' } }} />
      <Shape id="journey-4" morphId="journey-4" shape="ellipse" x={80} y={768} width={80} height={80}
        fill="secondary" background
        motion={{ entrance: { effect: 'pop', delay: 620, easing: 'spring' } }} />
      <Text id="comparison-left-1" role="data-label"
        x={240} y={432} width={624} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-left', delay: 340, distance: 32, duration: 500 } }}>Manual coordinates</Text>
      <Text id="comparison-right-1" role="data-label"
        x={1008} y={432} width={720} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 440, distance: 32, duration: 500 } }}>Checked 1920 px geometry</Text>
      <Text id="comparison-left-2" role="data-label"
        x={240} y={544} width={624} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-left', delay: 460, distance: 32, duration: 500 } }}>Repeated slide names</Text>
      <Text id="comparison-right-2" role="data-label"
        x={1008} y={544} width={720} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 560, distance: 32, duration: 500 } }}>Shared IDs map to Morph</Text>
      <Text id="comparison-left-3" role="data-label"
        x={240} y={656} width={624} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-left', delay: 580, distance: 32, duration: 500 } }}>Separate export files</Text>
      <Text id="comparison-right-3" role="data-label"
        x={1008} y={656} width={720} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 680, distance: 32, duration: 500 } }}>PPTX and browser preview</Text>
      <Text id="comparison-left-4" role="data-label"
        x={240} y={768} width={624} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-left', delay: 700, distance: 32, duration: 500 } }}>Review by eye</Text>
      <Text id="comparison-right-4" role="data-label"
        x={1008} y={768} width={720} height={72} fontSize={26} color="ink"
        motion={{ entrance: { effect: 'slide-right', delay: 800, distance: 32, duration: 500 } }}>Five agent-ready MCP tools</Text>
    </Slide>

    {/* 07 PRINCIPLE — depth push, kinetic quote word by word, orb breathes */}
    <Slide id="07-principle" archetype="quote-monument" title="Design moves with meaning"
      backgroundColor="secondary" transition="depth" duration={2000} easing="out-quint">
      <Text id="principle-title" role="title"
        x={128} y={128} width={1600} height={112} fontSize={48} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 60, duration: 500 } }}>Design moves with meaning</Text>
      <Text id="quote-mark" role="data-label"
        x={128} y={304} width={88} height={144} fontSize={60} color="accent" fontFace="Georgia"
        motion={{ entrance: { effect: 'zoom', delay: 120, duration: 640 } }}>"</Text>
      <Text id="quote-copy" role="quote"
        x={240} y={280} width={1424} height={320} fontSize={60} color="ink" fontFace="Georgia" fontWeight={500}
        motion={{ entrance: { effect: 'words', delay: 180, stagger: 110, duration: 840 } }}>
        A deck should travel from intent to impact.
      </Text>
      <Box id="quote-rule" x={240} y={704} width={320} height={8} fill="accent" background
        motion={{ entrance: { effect: 'wipe', delay: 820, duration: 480 } }} />
      <Text id="quote-credit" role="data-label"
        x={240} y={760} width={720} height={64} fontSize={24} color="muted"
        motion={{ entrance: { effect: 'fade', delay: 960, duration: 480 } }}>
        VEYRA / DESIGN PRINCIPLE
      </Text>
      <Shape id="principle-orb" shape="ellipse" x={1408} y={240} width={320} height={320}
        fill="accent" background
        motion={{
          entrance: { effect: 'zoom', delay: 80, duration: 1000 },
          ambient: { effect: 'breathe', period: 4800, amplitude: 24 }
        }} />
    </Slide>

    {/* 08 CLOSE — reveal transition, word build, floating ring, CTA wipes */}
    <Slide id="08-close" archetype="closing-lockup" title="Build the deck by rule"
      backgroundColor="dominant" transition="reveal" duration={1700} direction="up" easing="out-expo">
      <Text id="closing-title" role="title"
        x={128} y={256} width={1600} height={152} fontSize={64} color="ink" fontWeight={650}
        motion={{ entrance: { effect: 'words', delay: 80, stagger: 90, duration: 740 } }}>
        Build the deck by rule
      </Text>
      <Text id="closing-copy" role="body"
        x={128} y={448} width={1120} height={152} fontSize={30} color="muted"
        motion={{ entrance: { effect: 'rise', delay: 420, duration: 580 } }}>
        One contract keeps every output on brief.
      </Text>
      <Shape id="closing-ring" shape="ellipse" x={1472} y={144} width={320} height={320}
        fill="accent" background
        motion={{
          entrance: { effect: 'scale', delay: 100, duration: 1000 },
          ambient: { effect: 'float', period: 5200, amplitude: 16 }
        }} />
      <Box id="closing-action" x={128} y={736} width={528} height={88} fill="accent" background
        motion={{ entrance: { effect: 'wipe', delay: 560, duration: 520 } }} />
      <Text id="closing-action-label" role="data-label"
        x={160} y={744} width={464} height={64} fontSize={24} color="dominant" fontWeight={650}
        motion={{ entrance: { effect: 'fade', delay: 740, duration: 400 } }}>
        BUILD WITH VESP
      </Text>
      <Text id="closing-lockup" role="data-label"
        x={1264} y={744} width={432} height={112} fontSize={24} color="muted" align="right" valign="top"
        text={'VEYRA LABS\nDESIGN ENGINES'}
        motion={{ entrance: { effect: 'fade', delay: 860, duration: 400 } }} />
    </Slide>

  </Deck>
)
