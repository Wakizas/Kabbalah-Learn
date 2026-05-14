import React from 'react'
import {
  Crown,
  Lightbulb,
  Brain,
  Heart,
  Flame,
  Sun,
  Zap,
  Compass,
  Moon,
  Globe,
  Sparkles,
  Gem,
  Eye,
  BookOpen,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Chapter {
  id: number
  number: string
  title: string
  parentId: number | null
  order: number
  children?: Chapter[]
  _count?: { quizzes: number }
}

// ─── Chapter Synthesis Return Type ───────────────────────────────────────────

export interface MnemonicAids {
  acronym: string
  visualHook: string
  memoryPalace: string
  associationChain: string
}

export interface ChapterSynthesis {
  keyPoints: string[]
  essence: string
  color: string
  icon: React.ElementType
  detailedContent: string
  memorizationTable: { label: string; value: string }[]
  practiceTip: string
  connections: string[]
  mnemonicAids?: MnemonicAids
}

// ─── Small tree icon ──────────────────────────────────────────────────────

export function TreePineIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2L4 18h4l-4 4h16l-4-4h4L12 2z" />
    </svg>
  )
}

// ─── Chapter Syntheses ──────────────────────────────────────────────────────

export function getChapterSynthesis(chapter: Chapter): ChapterSynthesis {
  const title = chapter.title.toLowerCase()
  const num = chapter.number

  if (title.includes('arbre') && title.includes('vie') || title.includes('arbre séphirotique')) {
    return {
      essence: 'L\'Arbre séphirotique est la carte fondamentale de la Kabbale, représentant les 10 émanations divines par lesquelles l\'Infini se manifeste dans le monde fini.',
      keyPoints: [
        'Les 10 séphiroth sont les canaux de la lumière divine, chacune exprimant un attribut du Créateur',
        'L\'Arbre structure l\'univers en 4 mondes : Atsilouth (Émanation), Briah (Création), Iétsirah (Formation), Assiah (Action)',
        'Les 3 piliers (Droit, Central, Gauche) expriment l\'équilibre cosmique entre Clémence et Rigueur',
        'Daath, la séphirah cachée, représente le savoir initiatique — la connaissance qui transforme',
        'Les 22 sentiers relient les séphiroth entre elles, correspondant aux 22 arcanes majeurs du Tarot et aux 22 lettres de l\'alphabet hébraïque',
        'L\'Arbre est aussi un modèle de l\'homme cosmique : chaque séphirah correspond à une partie du corps et à un niveau de conscience',
        'La lumière descend de Kéther à Malhouth par la voie de l\'émanation, et l\'homme remonte de Malhouth à Kéther par la voie de l\'ascension',
        'L\'étude de l\'Arbre n\'est pas purement intellectuelle : chaque séphirah doit être vécue et intégrée dans la conscience',
      ],
      detailedContent: 'L\'Arbre de Vie est le diagramme central de la Kabbale, une carte qui décrit la structure de l\'univers et de la conscience humaine. Il se compose de dix séphiroth (émanations divines) reliées par vingt-deux sentiers, formant un réseau d\'énergie qui va de l\'Infini (Aïn Soph) jusqu\'à la matière dense. Les dix séphiroth sont, dans l\'ordre : Kéther, Hohmah, Binah, Hessed, Gébourah, Tiphéreth, Netsah, Hod, Iésod et Malhouth. Chacune est une étape de la manifestation, un filtre par lequel la lumière divine se condense. L\'Arbre se divise verticalement en trois piliers — Yakîn (Clémence), Boaz (Rigueur) et le Pilier central (Équilibre) — et horizontalement en quatre mondes d\'existence. Daath, la onzième séphirah invisible, se situe entre Hohmah-Binah et Tiphéreth, représentant le passage initiatique de la connaissance. Pour le kabbaliste, l\'Arbre est à la fois une carte cosmique, un schéma psychologique et un chemin de transformation spirituelle.',
      memorizationTable: [
        { label: 'Nombre de séphiroth', value: '10 (plus Daath, la cachée)' },
        { label: 'Séphiroth en ordre', value: 'Kéther → Hohmah → Binah → Hessed → Gébourah → Tiphéreth → Netsah → Hod → Iésod → Malhouth' },
        { label: 'Piliers', value: 'Yakîn (Droit), Boaz (Gauche), Central' },
        { label: 'Mondes', value: 'Atsilouth, Briah, Iétsirah, Assiah' },
        { label: 'Sentiers', value: '22 (arcanes majeurs / lettres hébraïques)' },
        { label: 'Séphirah cachée', value: 'Daath (Le Savoir / la Connaissance)' },
        { label: 'Origine', value: 'Aïn Soph (l\'Infini sans limites)' },
        { label: 'But de l\'Arbre', value: 'Manifestation de la lumière divine + ascension de la conscience' },
      ],
      practiceTip: 'Méditez sur l\'Arbre complet en visualisant la lumière descendant de Kéther vers Malhouth, puis remontant. Imaginez-vous debout dans l\'Arbre, chaque séphirah illuminant la partie correspondante de votre corps. Ce exercice de visualisation crée une résonance intérieure avec la structure cosmique.',
      connections: ['Les 10 Séphiroth', 'Les 4 Mondes', 'Les 3 Piliers', 'La Lumière divine'],
      mnemonicAids: {
        acronym: 'KHB HGT NHIM — « Kéther Héberge Binah, Hessed Garde Tiphéreth, Netsah, Hod, Iésod, Malhouth ». Les initiales forment la formule traditionnelle : K-H-B H-G-T N-H-I-M.',
        visualHook: 'L\'Arbre comme un corps humain debout : la tête blanche (Kéther), les yeux bleus (Hohmah/Binah), les bras bleu et rouge (Hessed/Gébourah), le cœur doré (Tiphéreth), les jambes verte et orange (Netsah/Hod), le bassin violet (Iésod), les pieds bruns (Malhouth).',
        memoryPalace: 'Imaginez-vous debout dans l\'Arbre de Vie. Votre crâne touche Kéther, vos yeux sont Hohmah et Binah, vos bras Hessed et Gébourah, votre cœur Tiphéreth, vos jambes Netsah et Hod, votre bassin Iésod, vos pieds Malhouth. Parcourez ce corps de haut en bas en nommant chaque séphirah.',
        associationChain: 'De l\'Infini (Aïn Soph) jaillit la Couronne (Kéther). La Couronne émet une étincelle de Sagesse (Hohmah) qui est recueillie par l\'Intelligence (Binah). De leur union naissent la Grâce (Hessed) et la Rigueur (Gébourah), que la Beauté (Tiphéreth) harmonise au centre. La Victoire (Netsah) et la Gloire (Hod) exécutent cette harmonie, le Fondement (Iésod) la synthétise, et le Royaume (Malhouth) la manifeste dans la matière.',
      },
      color: '#FADA5E',
      icon: TreePineIcon,
    }
  }
  if (title.includes('kéther') || title.includes('kether')) {
    return {
      essence: 'Kéther est la Couronne suprême, la première émanation divine, le point d\'origine pur d\'où jaillit toute la création.',
      keyPoints: [
        'Kéther = la Volonté divine pure, le point le plus élevé de l\'Arbre, au-delà de la compréhension humaine',
        'Nom divin : Ehiéh (« Je suis ») — l\'affirmation de l\'être absolu, le Nom qui résonne avec l\'existence même',
        'Archange : Métatron, le prince des faces, le plus élevé de la hiérarchie angélique, serviteur du trône divin',
        'Correspondance : la tête, le chakra couronne — le centre de connexion au divin au sommet du crâne',
        'Kéther est le point où l\'Infini (Aïn Soph) commence à se manifester — le premier voile de la création',
        'Ses couleurs sont le blanc pur et l\'or — la lumière indivise avant qu\'elle ne se diffracte à travers les séphiroth',
        'Kéther contient en germe tout ce qui sera révélé dans les neuf autres séphiroth, comme le chêne dans le gland',
        'La méditation sur Kéther élève la conscience au-delà de la pensée, dans le silence de l\'être pur',
      ],
      detailedContent: 'Kéther, la Couronne, est la première et la plus haute des séphiroth. Elle représente le premier scintillement de la lumière divine émergeant de l\'Infini (Aïn Soph). En Kéther, tout est un : pas encore de distinction, pas encore de forme, seulement la volonté pure d\'exister. Son Nom divin, Ehiéh, signifie « Je suis » — l\'affirmation absolue de l\'être. Métatron, son archange, est le prince des faces qui se tient devant le trône divin et transmet la volonté suprême aux hiérarchies inférieures. Le Hayoth haKodesch (Séraphins), son ordre angélique, brûle d\'amour divin dans la proximité du Créateur. Kéther correspond à la tête dans le corps cosmique et au chakra couronne dans l\'anatomie spirituelle. Sa planète, Reschith haGalgalim (les premiers tourbillons), symbolise le mouvement originel de la création. Pour le kabbaliste, atteindre la conscience de Kéther signifie s\'unir à la volonté divine et comprendre que tout émane d\'une source unique.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'כתר (Kéther)' },
        { label: 'Signification', value: 'La Couronne' },
        { label: 'Nom divin', value: 'Ehiéh (אהיה) — « Je suis »' },
        { label: 'Archange', value: 'Métatron' },
        { label: 'Ordre angélique', value: 'Hayoth haKodesch (Séraphins)' },
        { label: 'Planète', value: 'Reschith haGalgalim (Premiers tourbillons)' },
        { label: 'Corps', value: 'Tête (chakra couronne)' },
        { label: 'Monde', value: 'Atsilouth (Émanation)' },
        { label: 'Pilier', value: 'Central' },
        { label: 'Vertu', value: 'Humilité spirituelle / Consécration' },
        { label: 'Symbole', value: 'Baguette magique' },
      ],
      practiceTip: 'Asseyez-vous dans le silence et répétez intérieurement « Ehiéh » en visualisant une lumière blanche au sommet de votre crâne. Laissez toute pensée se dissoudre dans cette lumière. C\'est la méditation de l\'être pur, au-delà des concepts et des formes.',
      connections: ['Hohmah (la Sagesse qui jaillit)', 'Binah (l\'Intelligence qui reçoit)', 'Tiphéreth (le Fils qui reflète)', 'Daath (la Connaissance cachée)'],
      mnemonicAids: {
        acronym: 'EEMS — Ehiéh, Éveille, Métatron, Sommet : le Nom divin Ehiéh (« Je suis ») éveille l\'Archange Métatron au Sommet de l\'Arbre.',
        visualHook: 'Blanc pur et or — comme un soleil au zénith, une lumière aveuglante au sommet du crâne. La couronne d\'or sur une tête lumineuse.',
        memoryPalace: 'Placez Kéther au sommet de votre crâne. Imaginez une couronne de lumière blanche irradiant vers le haut. C\'est le plafond de votre palais de mémoire — le point le plus haut d\'où tout commence.',
        associationChain: 'L\'Infini (Aïn Soph) désire se manifester → un point de lumière apparaît : Kéther, la Couronne. De cette étincelle jaillit Hohmah (la Sagesse), comme un éclair qui illumine le vide.',
      },
      color: '#FFFFFF',
      icon: Crown,
    }
  }
  if (title.includes('hohmah') || title.includes('hokhmah') || title.includes('sagesse')) {
    return {
      essence: 'Hohmah est la Sagesse primordiale, l\'étincelle créatrice masculine qui jaillit de Kéther comme la lumière du soleil levant.',
      keyPoints: [
        'Hohmah = la Pensée divine, le principe masculin actif, l\'impulsion créatrice première qui initie tout mouvement',
        'Nom divin : Iah, la force créatrice qui initie le mouvement et le développement',
        'Archange : Raziel, gardien des secrets cosmiques et du livre de la connaissance cachée',
        'Pilier droit (Yakîn) : Clémence et expansion — l\'énergie qui donne sans retenue',
        'Hohmah est le premier mouvement après le repos de Kéther — l\'étincelle qui enflamme la création',
        'Correspondance : l\'œil droit, la capacité de voir la réalité spirituelle au-delà des apparences',
        'Ses Ophanim (Chérubins) sont les gardiens du seuil qui protègent les mystères de la Sagesse',
        'La Sagesse de Hohmah est intuitive et fulgurante — elle ne passe pas par le raisonnement mais par l\'illumination directe',
      ],
      detailedContent: 'Hohmah, la Sagesse, est la deuxième séphirah et la première sur le pilier droit de la Clémence. Elle représente le principe masculin actif, l\'étincelle créatrice qui jaillit de Kéther comme un éclair de lumière pure. Si Kéther est la volonté d\'être, Hohmah est la première expression de cette volonté — la pensée divine qui contient toutes les idées en germe. Son Nom divin, Iah, est la force qui initie le mouvement créateur. L\'archange Raziel, « le secret de Dieu », garde le livre où sont inscrits tous les secrets de la création. Les Ophanim (Chérubins) sont les roues célestes qui portent le char divin. Hohmah correspond à l\'œil droit du corps cosmique et à la planète Mazaloth (Uranus), l\'éveilleur qui apporte les illuminations soudaines. Dans la pratique, Hohmah développe l\'intuition spirituelle, cette compréhension fulgurante qui ne vient pas du raisonnement logique mais de l\'illumination directe de l\'âme. Le kabbaliste cultive Hohmah par le silence intérieur et l\'écoute des hauteurs.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'חכמה (Hohmah)' },
        { label: 'Signification', value: 'La Sagesse' },
        { label: 'Nom divin', value: 'Iah (יה) — Force créatrice' },
        { label: 'Archange', value: 'Raziel' },
        { label: 'Ordre angélique', value: 'Ophanim (Chérubins)' },
        { label: 'Planète', value: 'Mazaloth (Uranus)' },
        { label: 'Corps', value: 'Œil droit' },
        { label: 'Monde', value: 'Atsilouth (Émanation)' },
        { label: 'Pilier', value: 'Droit (Yakîn — Clémence)' },
        { label: 'Vertu', value: 'Obéissance spirituelle / Réceptivité' },
        { label: 'Symbole', value: 'Roue / Œil' },
      ],
      practiceTip: 'Pratiquez l\'écoute du silence : asseyez-vous calmement, fermez les yeux et tendez l\'oreille intérieure vers les hauteurs. Demandez à Raziel de vous révéler un secret de la création. La sagesse de Hohmah vient comme un éclair — soyez prêt à la recevoir dans le vide de votre esprit.',
      connections: ['Kéther (la source d\'où jaillit Hohmah)', 'Binah (le récepteur féminin)', 'Hessed (l\'amour qui en découle)', 'Tiphéreth (la beauté qui équilibre)'],
      mnemonicAids: {
        acronym: 'IROM — Iah, Raziel, Ophanim, Mazaloth : le Nom Iah révèle à Raziel les Ophanim dans la sphère de Mazaloth (Uranus).',
        visualHook: 'Bleu-gris clair — comme un éclair dans un ciel d\'aube. L\'œil droit qui voit au-delà des apparences, illuminé par une étincelle fulgurante.',
        memoryPalace: 'Placez Hohmah dans votre œil droit. Imaginez un éclair de lumière bleu-gris qui perce l\'obscurité — la révélation soudaine de la Sagesse intuitive.',
        associationChain: 'De Kéther (la Couronne), la lumière s\'éveille en Hohmah (la Sagesse) comme un éclair créateur. Cet éclair est ensuite reçu par Binah (l\'Intelligence) qui lui donne forme.',
      },
      color: '#8DA9C4',
      icon: Lightbulb,
    }
  }
  if (title.includes('binah') || title.includes('intelligence')) {
    return {
      essence: 'Binah est l\'Intelligence compréhensive, le principe féminin qui reçoit l\'étincelle de Hohmah et lui donne forme.',
      keyPoints: [
        'Binah = la Forme, le principe féminin récepteur, la Mère suprême qui structure la création',
        'Nom divin : Jéhovah (YHVH), le bâtisseur qui organise le chaos en harmonie — le Nom du Dieu qui structure',
        'Archange : Tsaphkiel, le contemplateur divin qui perçoit la beauté dans la structure de toutes choses',
        'Pilier gauche (Boaz) : Rigueur et structuration — la limite qui donne un contour à l\'infini',
        'Binah est la Mère cosmique : elle reçoit la semence de Hohmah et la porte dans son sein pour lui donner forme',
        'Correspondance : l\'œil gauche, la compréhension qui voit la structure derrière les phénomènes',
        'Ses Aralim (Trônes) sont les fondations sur lesquelles repose l\'édifice de la création',
        'La compréhension de Binah est analytique et profonde — elle pénètre la nature des choses par la méditation réfléchie',
      ],
      detailedContent: 'Binah, l\'Intelligence, est la troisième séphirah et la première du pilier gauche de la Rigueur. Elle représente le principe féminin récepteur, la Mère cosmique qui reçoit la semence créatrice de Hohmah et la porte dans son sein pour lui donner forme. Si Hohmah est l\'étincelle, Binah est le moule qui lui donne contour. Son Nom divin, Jéhovah (YHVH), est le Tétragramme — le Nom par lequel Dieu construit et organise la création. L\'archange Tsaphkiel est le contemplateur qui voit la beauté dans la structure de toutes choses. Les Aralim (Trônes) sont les fondations sur lesquelles repose l\'édifice cosmique. Binah correspond à l\'œil gauche et à la planète Chabtaï (Saturne), le maître du temps et des cycles. La compréhension (Binah) diffère de la sagesse (Hohmah) : là où Hohmah est fulgurante et intuitive, Binah est profonde et analytique. Ensemble, elles forment le premier couple créateur de l\'Arbre, le Père et la Mère dont naîtra toute la création inférieure.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'בינה (Binah)' },
        { label: 'Signification', value: "L'Intelligence" },
        { label: 'Nom divin', value: 'Jéhovah (יהוה) — Le Tétragramme' },
        { label: 'Archange', value: 'Tsaphkiel' },
        { label: 'Ordre angélique', value: 'Aralim (Trônes)' },
        { label: 'Planète', value: 'Chabtaï (Saturne)' },
        { label: 'Corps', value: 'Œil gauche' },
        { label: 'Monde', value: 'Atsilouth (Émanation)' },
        { label: 'Pilier', value: 'Gauche (Boaz — Rigueur)' },
        { label: 'Vertu', value: 'Discernement / Compréhension' },
        { label: 'Symbole', value: 'Squelette avec la faux' },
      ],
      practiceTip: 'Prenez un concept spirituel et méditez-le en profondeur : retournez-le sous tous les angles, cherchez ses implications et ses connections. C\'est l\'exercice de Binah — la compréhension qui ne se contente pas de savoir, mais qui pénètre l\'essence des choses par la réflexion patiente.',
      connections: ['Hohmah (l\'époux dont elle reçoit la lumière)', 'Kéther (la source au-dessus du couple)', 'Gébourah (la rigueur qu\'elle inspire)', 'Tiphéreth (le Fils qui naît de l\'union)'],
      mnemonicAids: {
        acronym: 'JTAF — Jéhovah, Tsaphkiel, Aralim, Forme : le Tétragramme Jéhovah donne Forme à travers Tsaphkiel et les Aralim (Trônes).',
        visualHook: 'Indigo profond — comme la nuit étoilée, l\'œil gauche qui pénètre la structure derrière les phénomènes. Le moule qui donne contour à l\'étincelle.',
        memoryPalace: 'Placez Binah dans votre œil gauche. Imaginez une sphère indigo qui reçoit l\'éclair de Hohmah et le contient comme un vaisseau maternel — la Mère cosmique qui structure la création.',
        associationChain: 'Hohmah (l\'étincelle) pénètre dans Binah (le moule) comme la semence dans le sein maternel. De cette union sacrée naîtront Hessed et Gébourah, l\'amour et la loi.',
      },
      color: '#3D3D6B',
      icon: Brain,
    }
  }
  if (title.includes('hessed') || title.includes('grâce')) {
    return {
      essence: 'Hessed est la Grâce expansive, l\'amour inconditionnel qui coule sans mesure, comme un océan de bonté divine.',
      keyPoints: [
        'Hessed = l\'Amour expansif, la générosité sans limites, la miséricorde infinie qui veut tout donner',
        'Nom divin : El (אל), la bonté suprême qui ne connaît pas de frontières ni de conditions',
        'Archange : Tsadkiel, l\'ange de la justice bienveillante et de la compassion divine',
        'Planète : Tsédek (Jupiter), l\'abondance et l\'expansion bénie, la planète de la générosité',
        'Hessed est le premier mouvement d\'amour après le couple Hohmah-Binah — il veut donner sans compter',
        'Correspondance : le bras droit, l\'action qui donne et bénit, le geste de l\'offrande',
        'Ses Haschmalim (Dominations) gouvernent l\'expansion harmonieuse de la grâce dans les mondes',
        'Sans Gébourah pour limiter son expansion, Hessed se dissoudrait dans une générosité sans forme ni direction',
      ],
      detailedContent: 'Hessed, la Grâce, est la quatrième séphirah et la deuxième du pilier droit de la Clémence. Elle représente l\'amour expansif et inconditionnel, la miséricorde qui veut tout donner sans rien attendre en retour. Son Nom divin, El, est la bonté suprême, la tendresse du Père qui ouvre les mains et laisse couler la bénédiction. L\'archange Tsadkiel est l\'ange de la justice bienveillante, et les Haschmalim (Dominations) gouvernent l\'expansion harmonieuse de la grâce. Hessed correspond au bras droit du corps cosmique — le membre qui donne et bénit — et à la planète Jupiter (Tsédek), l\'astre de l\'abondance et de l\'expansion. Le danger de Hessed est sa dispersion : sans la rigueur de Gébourah pour le structurer, l\'amour sans limites se dissout et perd son efficacité. Dans la tradition d\'Aïvanhov, Hessed est l\'énergie que l\'on cultive par la prière désintéressée, le don de soi et l\'acte de bonté gratuit. La véritable Grâce n\'est pas faiblesse mais force qui se donne.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'חסד (Hessed)' },
        { label: 'Signification', value: 'La Grâce' },
        { label: 'Nom divin', value: 'El (אל) — La Bonté suprême' },
        { label: 'Archange', value: 'Tsadkiel' },
        { label: 'Ordre angélique', value: 'Haschmalim (Dominations)' },
        { label: 'Planète', value: 'Tsédek (Jupiter)' },
        { label: 'Corps', value: 'Bras droit' },
        { label: 'Monde', value: 'Briah (Création)' },
        { label: 'Pilier', value: 'Droit (Yakîn — Clémence)' },
        { label: 'Vertu', value: 'Amour / Générosité' },
        { label: 'Symbole', value: 'Couronne / Tiare' },
      ],
      practiceTip: 'Pratiquez le don désintéressé : chaque jour, posez un acte de bonté sans rien attendre en retour — un sourire, une aide, une prière pour autrui. En cultivant Hessed, vous ouvrez le canal de la Grâce divine dans votre vie. Veillez cependant à ce que ce don reste équilibré par la sagesse.',
      connections: ['Gébourah (la Rigueur qui équilibre la Grâce)', 'Hohmah (la Sagesse qui guide l\'Amour)', 'Tiphéreth (la Beauté qui harmonise les deux)', 'Netsah (la Victoire qui prolonge la Grâce)'],
      mnemonicAids: {
        acronym: 'ETCH — El, Tsadkiel, Haschmalim, Cœur ouvert : le Nom El ouvre le Cœur par Tsadkiel et les Haschmalim (Dominations).',
        visualHook: 'Bleu lumineux — comme un océan de bonté débordant, le bras droit tendu pour donner. Un flot ininterrompu de lumière bleue qui coule sans mesure.',
        memoryPalace: 'Placez Hessed dans votre bras droit. Imaginez un fleuve de lumière bleue coulant de votre épaule vers votre main ouverte — l\'énergie de la Grâce qui donne sans compter.',
        associationChain: 'De l\'union Hohmah-Binah jaillit Hessed (la Grâce), un amour expansif qui veut tout donner. Mais sans limite, la Grâce se dissoudrait — alors Gébourah (la Rigueur) vient structurer ce don.',
      },
      color: '#4A90D9',
      icon: Heart,
    }
  }
  if (title.includes('gebourah') || title.includes('force') || title.includes('rigueur')) {
    return {
      essence: 'Gébourah est la Force justicière, la rigueur qui pose les limites nécessaires pour que la grâce ne devienne pas dissolution.',
      keyPoints: [
        'Gébourah = la Justice, la limite sacrée, la discipline qui protège l\'équilibre de la création',
        'Nom divin : Elohim Gibor, Dieu fort et puissant — la puissance qui structure et protège',
        'Archange : Kamaël, l\'ange de la justice divine et de la volonté ferme',
        'Planète : Madim (Mars), l\'énergie de transformation par le feu, la forge spirituelle',
        'Gébourah est le mur qui retient le débordement de Hessed — sans elle, l\'amour deviendrait indistinction',
        'Correspondance : le bras gauche, l\'action qui retient, discipline et protège',
        'Ses Séraphim (Puissances) sont les agents de purification par le feu et de la justice cosmique',
        'La vertu de Gébourah est le courage : la force morale de tenir bon face à l\'adversité et de dire non quand il le faut',
      ],
      detailedContent: 'Gébourah, la Force, est la cinquième séphirah et la deuxième du pilier gauche de la Rigueur. Elle représente la justice, la discipline et la limite sacrée sans laquelle la Grâce se dissoudrait. Son Nom divin, Elohim Gibor, signifie « Dieu fort et puissant » — la puissance qui forge, discipline et protège. L\'archange Kamaël est l\'ange de la justice divine, et les Séraphim (Puissances) sont les agents de la purification par le feu. Gébourah correspond au bras gauche du corps cosmique et à la planète Mars (Madim), la forge où les métaux imparfaits sont transformés. Le feu de Gébourah n\'est pas destructeur mais purificateur : il brûle l\'impur pour révéler l\'or spirituel. Dans l\'Arbre, Hessed et Gébourah forment un couple inséparable — l\'expansion et la contraction, le don et la limite. Le kabbaliste apprend à les équilibrer : trop de Grâce mène à la licence, trop de Rigueur mène à la tyrannie. La vertu de Gébourah est le courage, et son vice est la cruauté.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'גבורה (Gébourah)' },
        { label: 'Signification', value: 'La Force' },
        { label: 'Nom divin', value: 'Elohim Gibor (אלהים גבור) — Dieu fort' },
        { label: 'Archange', value: 'Kamaël' },
        { label: 'Ordre angélique', value: 'Séraphim (Puissances)' },
        { label: 'Planète', value: 'Madim (Mars)' },
        { label: 'Corps', value: 'Bras gauche' },
        { label: 'Monde', value: 'Briah (Création)' },
        { label: 'Pilier', value: 'Gauche (Boaz — Rigueur)' },
        { label: 'Vertu', value: 'Courage / Justice' },
        { label: 'Symbole', value: 'Épée' },
      ],
      practiceTip: 'Identifiez une situation où vous avez besoin de poser une limite ou de faire preuve de courage. Invoquez la force de Gébourah en visualisant une épée de lumière dans votre bras gauche. La discipline bienveillante est un acte d\'amour — elle protège ce qui est précieux. Pratiquez le jeûne ou l\'ascèse modérée pour fortifier votre volonté.',
      connections: ['Hessed (la Grâce qu\'elle équilibre)', 'Binah (l\'Intelligence qui inspire la Rigueur)', 'Tiphéreth (la Beauté qui harmonise)', 'Hod (la Gloire qui transmet la structure)'],
      mnemonicAids: {
        acronym: 'EKSF — Elohim Gibor, Kamaël, Séraphim, Forge : Dieu fort (Elohim Gibor) forge par Kamaël et les Séraphim dans la forge de Mars.',
        visualHook: 'Rouge ardent — comme le fer dans la forge, le bras gauche levant l\'épée de lumière. La flamme qui purifie et structure.',
        memoryPalace: 'Placez Gébourah dans votre bras gauche. Imaginez une épée de feu rouge dans votre main gauche — la discipline sacrée qui protège ce qui est précieux et tranche ce qui est impur.',
        associationChain: 'Hessed (la Grâce) donne sans mesure, mais Gébourah (la Rigueur) pose la limite nécessaire. Ensemble, elles s\'équilibrent dans Tiphéreth (la Beauté), comme deux ailes portant l\'oiseau.',
      },
      color: '#C41E3A',
      icon: Flame,
    }
  }
  if (title.includes('tiphreth') || title.includes('beauté')) {
    return {
      essence: 'Tiphéreth est la Beauté harmonieuse, le cœur de l\'Arbre, le point d\'équilibre parfait où grâce et rigueur se rejoignent dans la splendeur.',
      keyPoints: [
        'Tiphéreth = l\'Équilibre, le Fils, le Médiateur entre le haut et le bas, le Ciel et la Terre',
        'Nom divin : Eloha vaDaath, le Dieu de la connaissance intime — la connaissance qui unit',
        'Archange : Mikhaël, le protecteur, le gardien de la lumière centrale et le chef des armées célestes',
        'Planète : Chémesch (Soleil), la lumière dorée qui illumine tout l\'Arbre de sa splendeur',
        'Tiphéreth est le centre de gravité de l\'Arbre — tout converge vers lui comme les rayons vers le soleil',
        'Correspondance : le cœur et le plexus solaire — le centre où l\'être humain peut toucher le divin',
        'Ses Malahim (Vertus) accomplissent les miracles et manifestent la beauté de la création',
        'Tiphéreth est la conscience du Christ intérieur, le Médiateur qui rend possible l\'ascension vers les hauteurs',
      ],
      detailedContent: 'Tiphéreth, la Beauté, est la sixième séphirah et occupe le centre exact de l\'Arbre, sur le pilier central. Elle est le point d\'équilibre où Hessed et Gébourah se réconcilient dans la splendeur. Son Nom divin, Eloha vaDaath, signifie « Dieu de la connaissance » — la connaissance qui n\'est plus abstraite mais intime, vécue dans le cœur. L\'archange Mikhaël, « Qui est comme Dieu », est le protecteur de la lumière centrale et le chef des armées célestes. Les Malahim (Vertus) sont les anges des miracles. Tiphéreth correspond au cœur et au plexus solaire dans le corps cosmique, et au Soleil (Chémesch), la source de lumière et de vie. Dans la tradition d\'Aïvanhov, Tiphéreth est la conscience du Christ intérieur, le Fils qui unit le Père (Kéther) et la Mère (Binah), le Ciel et la Terre. C\'est par Tiphéreth que l\'homme peut s\'élever vers les mondes supérieurs, car le cœur est le seul organe capable de toucher les hauteurs spirituelles. La Beauté de Tiphéreth n\'est pas esthétique mais spirituelle : c\'est l\'harmonie parfaite des contraires.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'תפארת (Tiphéreth)' },
        { label: 'Signification', value: 'La Beauté' },
        { label: 'Nom divin', value: 'Eloha vaDaath (אלוה ודעת) — Dieu de la connaissance' },
        { label: 'Archange', value: 'Mikhaël' },
        { label: 'Ordre angélique', value: 'Malahim (Vertus)' },
        { label: 'Planète', value: 'Chémesch (Soleil)' },
        { label: 'Corps', value: 'Cœur / Plexus solaire' },
        { label: 'Monde', value: 'Briah (Création)' },
        { label: 'Pilier', value: 'Central' },
        { label: 'Vertu', value: 'Harmonie / Dévouement au divin' },
        { label: 'Symbole', value: 'Panacée universelle' },
      ],
      practiceTip: 'Chaque matin, placez votre main sur votre cœur et invoquez Mikhaël en disant : « Que la lumière du soleil central illumine mon être. » Visualisez une lumière dorée qui irradie de votre cœur et harmonise toutes les parties de votre être. C\'est la prière de Tiphéreth — la prière du cœur qui unit le ciel et la terre.',
      connections: ['Kéther (la Couronne qui se reflète dans le cœur)', 'Hessed et Gébourah (qu\'il équilibre)', 'Netsah et Hod (qu\'il envoie dans l\'action)', 'Iésod (le Fondement qu\'il alimente)'],
      mnemonicAids: {
        acronym: 'EMMS — Eloha vaDaath, Mikhaël, Malahim, Soleil : le Dieu de connaissance (Eloha vaDaath) illumine Mikhaël et les Malahim sous le Soleil central.',
        visualHook: 'Or éclatant — comme le soleil à midi, le cœur irradiant de lumière dorée. Le point central de l\'Arbre, là où tout converge comme les rayons vers le soleil.',
        memoryPalace: 'Placez Tiphéreth au centre de votre poitrine, dans votre cœur. Imaginez un soleil d\'or qui pulse et irradie sa lumière dans tout votre être — il harmonise les bras (Hessed/Gébourah) et envoie l\'énergie aux jambes (Netsah/Hod).',
        associationChain: 'La Grâce (Hessed) et la Rigueur (Gébourah) s\'affrontent, mais Tiphéreth (la Beauté) les réconcilie dans l\'harmonie parfaite. De ce cœur équilibré partent deux jambes : Netsah (la persévérance) et Hod (l\'intelligence communicante).',
      },
      color: '#FADA5E',
      icon: Sun,
    }
  }
  if (title.includes('netsah') || title.includes('victoire')) {
    return {
      essence: 'Netsah est la Victoire de l\'endurance, la persévérance triomphante qui permet de maintenir le cap spirituel à travers les épreuves.',
      keyPoints: [
        'Netsah = la Persévérance, l\'énergie durable qui ne faiblit jamais, la victoire sur le temps',
        'Nom divin : Jéhovah Tsébaoth, le Seigneur des armées célestes — la force qui triomphe par la patience',
        'Archange : Haniel, la grâce de Dieu, l\'ange de la beauté et de la victoire spirituelle',
        'Planète : Noga (Vénus), l\'harmonie et la beauté dans l\'action, l\'attraction magnétique',
        'Netsah est l\'énergie qui maintient le cap — la constance qui triomphe de l\'usure du temps',
        'Correspondance : la jambe droite, la marche qui avance sans dévier du chemin spirituel',
        'Ses Elohim (Principautés) organisent les forces de la nature et assurent la pérennité de la création',
        'Netsah et Hod forment le couple de l\'action : Netsah est l\'énergie qui pousse, Hod est l\'intelligence qui dirige',
      ],
      detailedContent: 'Netsah, la Victoire, est la septième séphirah et la troisième du pilier droit de la Clémence. Elle représente la persévérance triomphante, l\'énergie qui ne faiblit jamais et qui triomphe de l\'usure du temps. Son Nom divin, Jéhovah Tsébaoth, signifie « le Seigneur des armées » — la force qui triomphe non par la puissance brutale mais par la constance. L\'archange Haniel, « la grâce de Dieu », préside aux victoires spirituelles, et les Elohim (Principautés) organisent les forces de la nature. Netsah correspond à la jambe droite du corps cosmique et à la planète Vénus (Noga), l\'astre de l\'harmonie et de l\'attraction magnétique. Netsah est le principe de la continuité : là où Hessed donne avec passion, Netsah maintient dans la durée. Avec Hod, elle forme un couple : Netsah est l\'énergie qui pousse en avant, Hod est l\'intelligence qui dirige cette énergie. Le kabbaliste cultive Netsah par la fidélité à sa pratique spirituelle quotidienne, la constance dans l\'effort et la confiance que la victoire appartient à celui qui endure.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'נצח (Netsah)' },
        { label: 'Signification', value: 'La Victoire' },
        { label: 'Nom divin', value: 'Jéhovah Tsébaoth (יהוה צבאות)' },
        { label: 'Archange', value: 'Haniel' },
        { label: 'Ordre angélique', value: 'Elohim (Principautés)' },
        { label: 'Planète', value: 'Noga (Vénus)' },
        { label: 'Corps', value: 'Jambe droite' },
        { label: 'Monde', value: 'Iétsirah (Formation)' },
        { label: 'Pilier', value: 'Droit (Yakîn — Clémence)' },
        { label: 'Vertu', value: 'Persévérance / Fidélité' },
        { label: 'Symbole', value: 'Rose' },
      ],
      practiceTip: 'Engagez-vous dans une pratique spirituelle quotidienne et tenez-la pendant 40 jours sans exception. C\'est l\'exercice de Netsah : la constance qui forge la victoire. Priez Haniel de vous donner la force d\'endurer quand le découragement vient. La rose de Netsah ne fleurit que pour celui qui sait patienter.',
      connections: ['Hod (la Gloire qui canalise la Victoire)', 'Hessed (la Grâce qui inspire l\'endurance)', 'Tiphéreth (la Beauté qui donne la direction)', 'Iésod (le Fondement qui conserve l\'énergie)'],
      mnemonicAids: {
        acronym: 'JHEP — Jéhovah Tsébaoth, Haniel, Elohim, Persévérance : le Seigneur des armées (Jéhovah Tsébaoth) accorde la Persévérance par Haniel et les Elohim (Principautés).',
        visualHook: 'Vert émeraude — comme une rose qui s\'ouvre inlassablement, la jambe droite qui avance sans dévier. La couleur de la nature qui pousse avec ténacité.',
        memoryPalace: 'Placez Netsah dans votre jambe droite. Imaginez une rose verte qui pousse le long de votre jambe, chaque pas la faisant fleurir davantage — la persévérance qui triomphe du temps.',
        associationChain: 'De Tiphéreth (le cœur) part l\'énergie vers Netsah (la jambe droite), la persévérance qui maintient le cap. Netsah pousse avec Hod (la jambe gauche) qui dirige l\'intelligence. Ensemble, ils convergent vers Iésod (le Fondement).',
      },
      color: '#50C878',
      icon: Zap,
    }
  }
  if (title.includes('hod') || title.includes('gloire')) {
    return {
      essence: 'Hod est la Gloire de la transmission, l\'intelligence communicante qui transmute la lumière spirituelle en parole et en enseignement.',
      keyPoints: [
        'Hod = la Transmission, la parole créatrice, la rigueur dans la communication et l\'enseignement',
        'Nom divin : Elohim Tsébaoth, le Dieu des armées spirituelles — la force qui organise et transmet',
        'Archange : Raphaël, le guérisseur divin, l\'ange de la médecine et de la science spirituelle',
        'Planète : Kohave (Mercure), la communication rapide et précise, l\'intelligence analytique',
        'Hod est le penseur de l\'Arbre : il analyse, classifie, formule — il donne des mots à la lumière',
        'Correspondance : la jambe gauche, la marche consciente et réfléchie sur le chemin',
        'Ses Bneï Elohim (Archanges) sont les messagers qui transmettent la connaissance entre les mondes',
        'Hod est la séphirah du savant et du magicien : la connaissance précise des noms et des formules',
      ],
      detailedContent: 'Hod, la Gloire, est la huitième séphirah et la troisième du pilier gauche de la Rigueur. Elle représente l\'intelligence communicante, la capacité de formuler et de transmettre la lumière spirituelle sous forme de parole, d\'enseignement et de rituel. Son Nom divin, Elohim Tsébaoth, est « le Dieu des armées spirituelles » — la force qui organise et transmet avec précision. L\'archange Raphaël est le guérisseur divin, et les Bneï Elohim (Archanges) sont les messagers qui transmettent la connaissance entre les mondes. Hod correspond à la jambe gauche du corps cosmique et à la planète Mercure (Kohave), l\'astre de la communication et de l\'intelligence analytique. Si Netsah est l\'énergie qui pousse, Hod est l\'intelligence qui dirige — ensemble, ils assurent que l\'action spirituelle est à la fois puissante et précise. Hod est la séphirah du savant et du magicien : c\'est par la connaissance exacte des Noms divins et des formules sacrées que l\'on peut coopérer avec les forces cosmiques. La vertu de Hod est la vérité et la sincérité.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'הוד (Hod)' },
        { label: 'Signification', value: 'La Gloire' },
        { label: 'Nom divin', value: 'Elohim Tsébaoth (אלהים צבאות)' },
        { label: 'Archange', value: 'Raphaël' },
        { label: 'Ordre angélique', value: 'Bneï Elohim (Archanges)' },
        { label: 'Planète', value: 'Kohave (Mercure)' },
        { label: 'Corps', value: 'Jambe gauche' },
        { label: 'Monde', value: 'Iétsirah (Formation)' },
        { label: 'Pilier', value: 'Gauche (Boaz — Rigueur)' },
        { label: 'Vertu', value: 'Vérité / Sincérité' },
        { label: 'Symbole', value: 'Livre' },
      ],
      practiceTip: 'Pratiquez l\'art de la prière formulée : au lieu de prier vaguement, utilisez des paroles précises et conscientes. Invoquez Raphaël pour la guérison en nommant exactement ce qui doit être guéri. La puissance de Hod réside dans la précision du verbe — nommer une chose, c\'est la maîtriser.',
      connections: ['Netsah (la Victoire qui fournit l\'énergie)', 'Gébourah (la Rigueur qui structure la pensée)', 'Tiphéreth (la Beauté qui inspire la parole)', 'Iésod (le Fondement qui reçoit la formule)'],
      mnemonicAids: {
        acronym: 'ERBV — Elohim Tsébaoth, Raphaël, Bneï Elohim, Vérité : le Dieu des armées spirituelles (Elohim Tsébaoth) transmet la Vérité par Raphaël et les Bneï Elohim (Archanges messagers).',
        visualHook: 'Orange ambre — comme un livre ouvert sous une lampe, la jambe gauche qui avance avec précision et réflexion. La couleur de la communication et de l\'intelligence.',
        memoryPalace: 'Placez Hod dans votre jambe gauche. Imaginez un livre lumineux orange à vos pieds, chaque page contenant une formule sacrée — l\'intelligence communicante qui dirige vos pas avec précision.',
        associationChain: 'Netsah (la Victoire) pousse avec force, mais Hod (la Gloire) oriente cette force avec intelligence. Ensemble, ils forment le couple de l\'action efficace : l\'énergie plus la précision. Ils se rejoignent dans Iésod (le Fondement).',
      },
      color: '#FF8C00',
      icon: Compass,
    }
  }
  if (title.includes('iesod') || title.includes('fondement')) {
    return {
      essence: 'Iésod est le Fondement, la base lumineuse qui relie le monde spirituel au monde matériel, comme la lune reflète la lumière du soleil.',
      keyPoints: [
        'Iésod = le Pont, l\'imagination créatrice, le réservoir des énergies qui descendent vers la matière',
        'Nom divin : Chadaï El Haï, le Tout-Puissant vivant — la force vitale qui anime tout',
        'Archange : Gabriel, le messager des révélations, l\'ange de l\'Annonciation et des visions',
        'Planète : Lévana (Lune), le reflet de la lumière solaire, les cycles et les rythmes de la vie',
        'Iésod est le réservoir qui collecte toutes les énergies des séphiroth supérieures avant de les déverser dans Malhouth',
        'Correspondance : le sexe et les organes de la reproduction — la créativité et la vitalité',
        'Ses Kéroubim (Anges) sont les gardiens du seuil entre le monde spirituel et le monde matériel',
        'Iésod gouverne l\'imagination et l\'astral — un Iésod impur crée des illusions, un Iésod purifié révèle les visions véritables',
      ],
      detailedContent: 'Iésod, le Fondement, est la neuvième séphirah, située sur le pilier central juste au-dessus de Malhouth. Elle est la base qui soutient tout l\'édifice, le réservoir qui collecte les énergies de toutes les séphiroth supérieures avant de les déverser dans le monde matériel. Son Nom divin, Chadaï El Haï, signifie « le Tout-Puissant vivant » — la force vitale qui anime tout ce qui existe. L\'archange Gabriel, le messager des révélations, préside aux visions et à l\'Annonciation. Les Kéroubim (Anges) sont les gardiens du seuil. Iésod correspond au sexe et à la vitalité créatrice dans le corps cosmique, et à la Lune (Lévana), l\'astre qui reflète la lumière du soleil et gouverne les cycles et les rythmes. C\'est la séphirah de l\'imagination et de l\'astral : un Iésod impur crée des fantasmes et des illusions, tandis qu\'un Iésod purifié devient un miroir fidèle des mondes supérieurs. Pour Aïvanhov, la purification d\'Iésod par la sublimation de l\'énergie sexuelle est l\'une des clés de l\'ascension spirituelle.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'יסוד (Iésod)' },
        { label: 'Signification', value: 'Le Fondement' },
        { label: 'Nom divin', value: 'Chadaï El Haï (שדי אל חי) — Le Vivant' },
        { label: 'Archange', value: 'Gabriel' },
        { label: 'Ordre angélique', value: 'Kéroubim (Anges)' },
        { label: 'Planète', value: 'Lévana (Lune)' },
        { label: 'Corps', value: 'Sexe / Organes reproducteurs' },
        { label: 'Monde', value: 'Iétsirah (Formation)' },
        { label: 'Pilier', value: 'Central' },
        { label: 'Vertu', value: 'Pureté / Intégrité' },
        { label: 'Symbole', value: 'Élixir de la vie immortelle' },
      ],
      practiceTip: 'Avant de dormir, purifiez votre imagination en visualisant une lumière argentée lunaire qui nettoie votre être entier. Demandez à Gabriel de vous révéler, durant le sommeil, les images véritables de votre chemin spirituel. Le matin, notez vos rêves — ils sont les messages d\'Iésod.',
      connections: ['Tiphéreth (la Beauté qui alimente le Fondement)', 'Netsah et Hod (les énergies qu\'Iésod synthétise)', 'Malhouth (le Royaume qu\'Iésod alimente)', 'Daath (le Savoir caché qui fait écho à Iésod)'],
      mnemonicAids: {
        acronym: 'CGKP — Chadaï El Haï, Gabriel, Kéroubim, Pureté : le Tout-Puissant vivant (Chadaï El Haï) accorde la Pureté par Gabriel et les Kéroubim (Anges gardiens).',
        visualHook: 'Violet améthyste — comme la lune qui reflète la lumière du soleil, le bassin qui collecte toutes les énergies. Un miroir lunaire argenté teinté de violet.',
        memoryPalace: 'Placez Iésod dans votre bassin. Imaginez un lac de lumière violette sous la lune, recueillant les eaux de toutes les séphiroth supérieures avant de les déverser dans Malhouth — le réservoir cosmique.',
        associationChain: 'Netsah et Hod (les jambes) convergent vers Iésod (le bassin), qui synthétise toutes les énergies. Comme la lune reflète le soleil, Iésod reflète Tiphéreth et prépare la lumière pour Malhouth (le Royaume).',
      },
      color: '#9370DB',
      icon: Moon,
    }
  }
  if (title.includes('malhouth') || title.includes('royaume')) {
    return {
      essence: 'Malhouth est le Royaume, la sphère où la lumière divine se manifeste dans la matière, le but ultime de la création.',
      keyPoints: [
        'Malhouth = la Manifestation, la Mère divine inférieure, la Shekhinah (la Présence divine) dans le monde',
        'Nom divin : Adonaï Méleh, le Seigneur Roi de l\'univers — la royauté qui gouverne la matière',
        'Archange : Ouriel / Sandalfon, l\'ange qui tresse les couronnes de prières et les élève vers le trône',
        'Planète : Aretz (Terre), le plan d\'action où tout se réalise dans la matière dense',
        'Malhouth est le but de la création : la lumière divine doit descendre jusqu\'ici pour accomplir son œuvre',
        'Correspondance : les pieds, le contact avec la terre, l\'ancrage dans le monde matériel',
        'Ses Ischim (Communion des Saints) sont les âmes des justes qui ont sanctifié la matière par leur vie',
        'Malhouth n\'a pas de vertu propre mais reflète toutes les vertus — elle est le miroir de l\'Arbre tout entier',
      ],
      detailedContent: 'Malhouth, le Royaume, est la dixième et dernière séphirah, située à la base du pilier central. Elle est la sphère où la lumière divine, après avoir traversé les neuf séphiroth supérieures, se manifeste enfin dans la matière. Son Nom divin, Adonaï Méleh, signifie « le Seigneur Roi » — la royauté qui gouverne le monde de l\'action. L\'archange Ouriel (ou Sandalfon) tresse les couronnes de prières et les élève vers le trône divin. Les Ischim (Communion des Saints) sont les âmes des justes qui ont sanctifié la matière. Malhouth correspond aux pieds du corps cosmique et à la Terre (Aretz), le plan où tout se réalise concrètement. Elle est la Shekhinah, la Présence divine qui réside dans le monde. Malhouth n\'a pas de vertu propre mais reflète toutes les vertus de l\'Arbre, comme la lune reflète la lumière du soleil. Pour Aïvanhov, le but de l\'homme est d\'élever Malhouth vers Kéther — de spiritualiser la matière et de manifester le divin dans le monde quotidien. La prière, le travail et l\'amour conscient sont les moyens de cette ascension.',
      memorizationTable: [
        { label: 'Nom hébreu', value: 'מלכות (Malhouth)' },
        { label: 'Signification', value: 'Le Royaume' },
        { label: 'Nom divin', value: 'Adonaï Méleh (אדני מלך) — Seigneur Roi' },
        { label: 'Archange', value: 'Ouriel / Sandalfon' },
        { label: 'Ordre angélique', value: 'Ischim (Communion des Saints)' },
        { label: 'Planète', value: 'Aretz (Terre)' },
        { label: 'Corps', value: 'Pieds' },
        { label: 'Monde', value: 'Assiah (Action)' },
        { label: 'Pilier', value: 'Central' },
        { label: 'Vertu', value: 'Humilité / Service' },
        { label: 'Symbole', value: 'Pierre philosophale' },
      ],
      practiceTip: 'Transformez chaque acte quotidien en prière : en cuisinant, en nettoyant, en marchant, dites intérieurement « Adonaï ». C\'est l\'exercice de Malhouth — sanctifier la matière par la conscience. La Pierre philosophale n\'est pas un minéral mais la matière de votre vie transformée par la présence divine.',
      connections: ['Iésod (le Fondement qui alimente le Royaume)', 'Tiphéreth (la Beauté qui se manifeste dans la matière)', 'Kéther (la Couronne que Malhouth aspire à rejoindre)', 'Les 4 Mondes (dont Malhouth est l\'aboutissement)'],
      mnemonicAids: {
        acronym: 'AOIH — Adonaï Méleh, Ouriel, Ischim, Humilité : le Seigneur Roi (Adonaï Méleh) accorde l\'Humilité par Ouriel et les Ischim (Communion des Saints).',
        visualHook: 'Brun terreux — comme la terre fertile sous les pieds, les racines de l\'Arbre ancrées dans le sol. La Shekhinah, Présence divine dans la matière.',
        memoryPalace: 'Placez Malhouth sous vos pieds. Imaginez la terre sacrée sous vos pas, rayonnant d\'une lumière brune et dorée — chaque pas est une prière, chaque acte sanctifie la matière.',
        associationChain: 'Iésod (le Fondement) déverse ses eaux lumineuses dans Malhouth (le Royaume), la terre qui reçoit tout. Et de Malhouth, l\'homme peut remonter vers Kéther — du pied de l\'Arbre jusqu\'à sa Couronne, accomplissant le grand cycle de l\'ascension.',
      },
      color: '#8B4513',
      icon: Globe,
    }
  }
  if (title.includes('hiérarchie') || title.includes('ange') || title.includes('archange') || title.includes('angél')) {
    return {
      essence: 'Les hiérarchies angéliques sont les intermédiaires entre le divin et l\'humain, organisées en neuf chœurs qui transmettent la lumière à travers les mondes.',
      keyPoints: [
        '9 chœurs angéliques organisés en 3 triades correspondant aux 3 mondes supérieurs',
        '1re Triade (monde divin) : Séraphins (amour), Chérubins (sagesse), Trônes (justice) — brûlent de la proximité divine',
        '2e Triade (monde spirituel) : Dominations (gouvernement), Vertus (force/miracles), Puissances (purification) — organisent la création',
        '3e Triade (monde psychique) : Principautés (guidance), Archanges (protection/révélation), Anges (messagers) — guident les humains',
        'Chaque chœur angélique correspond à une séphirah et transmet son énergie spécifique vers les mondes inférieurs',
        'Les Séraphins brûlent d\'amour divin auprès du trône de Kéther — ils sont les plus proches du Créateur',
        'L\'ange gardien appartient au 9e chœur (Anges) mais peut appeler les chœurs supérieurs en cas de besoin',
        'L\'homme peut coopérer avec les hiérarchies angéliques par la prière, la pureté et l\'élévation de conscience',
      ],
      detailedContent: 'Les hiérarchies angéliques, selon la tradition kabbalistique reprise par Aïvanhov, sont organisées en neuf chœurs répartis en trois triades. La première triade (Séraphins, Chérubins, Trônes) réside dans le monde divin d\'Atsilouth et correspond aux trois séphiroth supérieures : Kéther (Séraphins brûlant d\'amour), Hohmah (Chérubins gardant la Sagesse) et Binah (Trônes portant la Justice). La deuxième triade (Dominations, Vertus, Puissances) opère dans le monde de Briah et correspond à Hessed (Dominations gouvernant la Grâce), Tiphéreth (Vertus accomplissant les miracles) et Gébourah (Puissances purifiant par le feu). La troisième triade (Principautés, Archanges, Anges) agit dans le monde d\'Iétsirah et correspond à Netsah (Principautés), Hod (Archanges messagers) et Iésod-Malhouth (Anges gardiens). Chaque chœur transmet la lumière divine au chœur inférieur, comme une cascade lumineuse. L\'ange gardien, au neuvième chœur, est le plus proche de l\'homme mais peut solliciter l\'aide de tous les chœurs supérieurs.',
      memorizationTable: [
        { label: '1re Triade (Divin)', value: 'Séraphins → Chérubins → Trônes' },
        { label: 'Séraphins', value: 'Amour divin — Kéther' },
        { label: 'Chérubins', value: 'Sagesse / Connaissance — Hohmah' },
        { label: 'Trônes', value: 'Justice / Ordre — Binah' },
        { label: '2e Triade (Spirituel)', value: 'Dominations → Vertus → Puissances' },
        { label: 'Dominations', value: 'Gouvernement — Hessed' },
        { label: 'Vertus', value: 'Miracles / Force — Tiphéreth' },
        { label: 'Puissances', value: 'Purification — Gébourah' },
        { label: '3e Triade (Psychique)', value: 'Principautés → Archanges → Anges' },
        { label: 'Principautés', value: 'Guidance des nations — Netsah' },
        { label: 'Archanges', value: 'Protection / Révélation — Hod' },
        { label: 'Anges', value: 'Messagers / Gardiens — Iésod-Malhouth' },
      ],
      practiceTip: 'Chaque matin, saluez votre ange gardien et demandez-lui de vous guider. Le soir, remerciez-le pour sa protection. Pour les besoins spécifiques, invoquez l\'archange correspondant : Mikhaël pour la protection, Raphaël pour la guérison, Gabriel pour les révélations, Ouriel pour la paix.',
      connections: ['Les 10 Séphiroth (chaque chœur correspond à une séphirah)', 'Les 4 Mondes (les 3 triades)', 'Les Noms divins (qui activent les hiérarchies)', 'L\'Homme (qui coopère avec les anges)'],
      mnemonicAids: {
        acronym: 'SCP · DVP · PAA — Séraphins-Chérubins-Trônes (divine), Dominations-Vertus-Puissances (créatrice), Principautés-Archanges-Anges (formatrice). De haut en bas, la lumière descend par ces 3 triades.',
        visualHook: 'Trois cercles concentriques de lumière : le cercle intérieur blanc (triade divine brûlant près de Dieu), le cercle moyen bleu (triade créatrice organisant le cosmos), le cercle extérieur vert (triade formatrice guidant les humains).',
        memoryPalace: 'Imaginez un temple à trois étages. Au rez-de-chaussée, les Anges et Archanges vous accueillent. Au premier étage, les Dominations et Vertus organisent. Au sommet, les Séraphins brûlent auprès du trône. Montez d\'étage en étage en nommant les chœurs.',
        associationChain: 'Les Séraphins brûlent d\'amour auprès de Dieu → ils transmettent cette chaleur aux Chérubins (sagesse) puis aux Trônes (justice). De là, la lumière passe aux Dominations (gouvernement) → Vertus (miracles) → Puissances (purification). Enfin, Principautés guident → Archanges protègent → Anges gardiens accompagnent chaque humain.',
      },
      color: '#FFD700',
      icon: Sparkles,
    }
  }
  if (title.includes('nom') && title.includes('dieu')) {
    return {
      essence: 'Les Noms divins sont les clés vibratoires qui ouvrent les portes de chaque séphirah, des formules sacrées qui activent les énergies cosmiques.',
      keyPoints: [
        'Chaque séphirah possède un Nom divin unique — une fréquence sacrée spécifique qui résonne avec son énergie',
        'La prononciation consciente du Nom active l\'énergie correspondante dans l\'Arbre et attire ses bénédictions',
        'Les 10 Noms principaux : Ehiéh, Iah, Jéhovah, El, Elohim Gibor, Eloha vaDaath, Jéhovah Tsébaoth, Elohim Tsébaoth, Chadaï El Haï, Adonaï Méleh',
        'Le Tétragramme (YHVH) est le Nom suprême qui contient tous les autres — ses quatre lettres encodent la structure de la création',
        'Les 72 Noms de Dieu sont dérivés des trois versets de l\'Exode (14:19-21) et encodent les forces créatrices de l\'univers',
        'La méditation sur les Noms élève la conscience vers les mondes supérieurs et purifie les centres spirituels',
        'Le Nom n\'est pas un simple mot mais une vibration — il faut le prononcer avec le cœur et l\'intention pure',
        'Les Noms divins sont la science du verbe créateur : celui qui maîtrise les Noms maîtrise les forces de l\'Arbre',
      ],
      detailedContent: 'Les Noms divins, dans la tradition kabbalistique, sont bien plus que des appellations : ce sont des formules vibratoires qui ouvrent les portes de chaque séphirah et activent ses énergies spécifiques. Les dix Noms principaux correspondent aux dix séphiroth : Ehiéh (Kéther), Iah (Hohmah), Jéhovah (Binah), El (Hessed), Elohim Gibor (Gébourah), Eloha vaDaath (Tiphéreth), Jéhovah Tsébaoth (Netsah), Elohim Tsébaoth (Hod), Chadaï El Haï (Iésod) et Adonaï Méleh (Malhouth). Le Tétragramme YHVH, le Nom de quatre lettres, est considéré comme le Nom suprême qui contient tous les autres : le Yod (le Père/la Sagesse), le Hé (la Mère/l\'Intelligence), le Vav (le Fils/la Beauté) et le Hé final (la Fille/le Royaume). Les 72 Noms de Dieu, dérivés des trois versets de l\'Exode, sont des clés plus spécifiques qui encodent les forces créatrices. Pour Aïvanhov, la prononciation consciente des Noms divins est un acte de magie sacrée : elle crée une résonance entre l\'âme humaine et les énergies cosmiques, permettant à l\'homme de coopérer consciemment avec la création divine.',
      memorizationTable: [
        { label: 'Kéther', value: 'Ehiéh (אהיה) — « Je suis »' },
        { label: 'Hohmah', value: 'Iah (יה) — Force créatrice' },
        { label: 'Binah', value: 'Jéhovah (יהוה) — Le Tétragramme' },
        { label: 'Hessed', value: 'El (אל) — Bonté suprême' },
        { label: 'Gébourah', value: 'Elohim Gibor (אלהים גבור) — Dieu fort' },
        { label: 'Tiphéreth', value: 'Eloha vaDaath (אלוה ודעת) — Dieu de la connaissance' },
        { label: 'Netsah', value: 'Jéhovah Tsébaoth (יהוה צבאות)' },
        { label: 'Hod', value: 'Elohim Tsébaoth (אלהים צבאות)' },
        { label: 'Iésod', value: 'Chadaï El Haï (שדי אל חי) — Le Tout-Puissant vivant' },
        { label: 'Malhouth', value: 'Adonaï Méleh (אדני מלך) — Seigneur Roi' },
        { label: 'Nom suprême', value: 'YHVH (יהוה) — Contient tous les Noms' },
        { label: '72 Noms', value: 'Exode 14:19-21 — Forces créatrices' },
      ],
      practiceTip: 'Choisissez un Nom divin en fonction du domaine que vous souhaitez éveiller. Répétez-le lentement 72 fois avec une respiration profonde, en visualisant la séphirah correspondante qui s\'illumine. Par exemple, « El » pour éveiller la Grâce dans votre cœur, ou « Adonaï Méleh » pour sanctifier votre vie matérielle.',
      connections: ['Les 10 Séphiroth (chaque Nom correspond à une séphirah)', 'Les Hiérarchies angéliques (qui répondent aux Noms)', 'La Lumière (qui est activée par les Noms)', 'Les 4 Mondes (les Noms résonnent à travers les mondes)'],
      mnemonicAids: {
        acronym: 'EIJE · EE · EJEC · AA — Les 4 paires : Ehiéh-Iah-Jéhovah-El (Kéther→Hessed), Elohim Gibor-Eloha vaDaath (Gébourah→Tiphéreth), Jéhovah Tsébaoth-Elohim Tsébaoth (Netsah→Hod), Chadaï El Haï-Adonaï Méleh (Iésod→Malhouth).',
        visualHook: 'Chaque Nom comme une clé lumineuse : Ehiéh brille blanc, Iah bleu-gris, Jéhovah indigo, El bleu, Elohim Gibor rouge, Eloha vaDaath or, Jéhovah Tsébaoth vert, Elohim Tsébaoth orange, Chadaï El Haï violet, Adonaï Méleh brun.',
        memoryPalace: 'Parcourez l\'Arbre de haut en bas. À Kéther, dites « Ehiéh » (Je suis). À Hohmah, « Iah ». À Binah, « Jéhovah ». Puis « El » (Hessed), « Elohim Gibor » (Gébourah), « Eloha vaDaath » (Tiphéreth), « Jéhovah Tsébaoth » (Netsah), « Elohim Tsébaoth » (Hod), « Chadaï El Haï » (Iésod), « Adonaï Méleh » (Malhouth).',
        associationChain: 'Le Nom « Je suis » (Ehiéh) affirme l\'être en Kéther → la force créatrice (Iah) jaillit en Hohmah → le Tétragramme (Jéhovah) structure en Binah → la bonté (El) se donne en Hessed → la puissance (Elohim Gibor) forge en Gébourah → la connaissance (Eloha vaDaath) unit en Tiphéreth → les armées (Tsébaoth) combattent en Netsah et Hod → le Vivant (Chadaï El Haï) anime en Iésod → le Roi (Adonaï Méleh) gouverne en Malhouth.',
      },
      color: '#C4A35A',
      icon: Gem,
    }
  }
  if (title.includes('lumière') || title.includes('lumiere')) {
    return {
      essence: 'La lumière est la substance même de la création, l\'énergie primordiale qui anime tout ce qui existe, du plus subtil au plus dense.',
      keyPoints: [
        'La lumière divine se condense à travers les séphiroth, passant du subtil au dense — de Kéther (lumière blanche) à Malhouth (matière)',
        'L\'homme est un conducteur de lumière — sa pureté détermine sa capacité de canaliser et de transmettre la lumière céleste',
        'La purification du corps, de l\'âme et de l\'esprit permet de mieux conduire la lumière sans la déformer',
        'La prière et la méditation attirent la lumière céleste dans le monde matériel — elles sont les « fils électriques » de l\'âme',
        'La lumière contient toutes les qualités divines : amour, sagesse, vérité, puissance — elle se diffracte à travers les séphiroth comme la lumière blanche à travers un prisme',
        'Les impuretés dans l\'être humain font obstacle à la lumière — elles créent des « courts-circuits » qui déforment la manifestation divine',
        'La mission de l\'homme est de devenir un conducteur parfait, laissant la lumière divine circuler librement du Ciel vers la Terre',
        'L\'Arbre de Vie est le schéma du circuit lumineux cosmique — les séphiroth sont les transformateurs qui adaptent la tension divine',
      ],
      detailedContent: 'Pour Aïvanhov, la lumière n\'est pas une simple métaphore : c\'est la substance réelle de la création, l\'énergie primordiale dont tout est fait. La lumière divine, émanant de l\'Infini, se condense progressivement à travers les dix séphiroth comme la lumière blanche à travers un prisme — chaque séphirah la filtrant, la colorant, l\'adaptant à un niveau de manifestation. De Kéther (lumière blanche indivise) à Malhouth (matière dense), la lumière passe du plus subtil au plus dense. L\'homme, microcosme de l\'Arbre, est un conducteur de cette lumière : selon sa pureté, il peut la canaliser fidèlement ou la déformer. Les impuretés morales et spirituelles créent des « courts-circuits » qui bloquent ou dévient la lumière. La prière, la méditation et la purification sont les moyens de nettoyer le canal. La mission spirituelle de l\'homme est de devenir un conducteur parfait — un pont vivant entre le Ciel et la Terre — laissant la lumière divine circuler librement pour illuminer le monde matériel. C\'est le sens profond de l\'Arbre de Vie comme circuit lumineux.',
      memorizationTable: [
        { label: 'Nature de la lumière', value: 'Substance réelle de la création, énergie primordiale' },
        { label: 'Source', value: 'Aïn Soph → Kéther → séphiroth → Malhouth' },
        { label: 'Analogie du prisme', value: 'Lumière blanche diffractée en couleurs par les séphiroth' },
        { label: 'Rôle de l\'homme', value: 'Conducteur de lumière entre Ciel et Terre' },
        { label: 'Obstacles', value: 'Impuretés = courts-circuits dans le canal' },
        { label: 'Moyens de purification', value: 'Prière, méditation, ascèse, amour' },
        { label: 'But', value: 'Illumination du monde matériel par la lumière divine' },
        { label: 'L\'Arbre', value: 'Circuit lumineux cosmique avec transformateurs' },
      ],
      practiceTip: 'Chaque matin, faites l\'exercice du soleil : face au soleil levant, respirez sa lumière et visualisez-la pénétrant par le sommet de votre crâne, descendant à travers votre corps, purifiant chaque centre. Vous êtes un canal — laissez la lumière couler librement sans la retenir. Le soir, envoyez cette lumière à ceux qui en ont besoin.',
      connections: ['Les 10 Séphiroth (les transformateurs de lumière)', 'L\'Arbre de Vie (le circuit)', 'Les Noms divins (qui activent la lumière)', 'L\'Homme (le conducteur)'],
      mnemonicAids: {
        acronym: 'PPCP — Purifier, Prier, Canaliser, Propager : les 4 étapes pour devenir un conducteur de lumière. Purifier le canal, Prier pour attirer la lumière, Canaliser sans déformer, Propager vers ceux qui en ont besoin.',
        visualHook: 'Un prisme qui décompose la lumière blanche en 10 couleurs. La lumière blanche de Kéther se diffracte à travers les séphiroth comme un arc-en-ciel cosmique, du blanc au brun.',
        memoryPalace: 'Imaginez l\'Arbre comme un circuit électrique. Kéther est la centrale, les sentiers sont les câbles, les séphiroth sont les transformateurs, vous êtes l\'ampoule. Purifiez le câblage par la prière et la méditation.',
        associationChain: 'La lumière divine émane de l\'Infini → entre dans Kéther (blanc pur) → se diffracte à travers chaque séphirah → chaque couleur est une qualité divine → l\'homme purifié peut capter et transmettre cette lumière → le monde matériel (Malhouth) s\'illumine.',
      },
      color: '#FFE4B5',
      icon: Sun,
    }
  }
  if (title.includes('pilier')) {
    return {
      essence: 'Les trois piliers de l\'Arbre représentent les principes actif, passif et équilibrant — le ternaire fondamental qui structure toute la création.',
      keyPoints: [
        'Pilier droit (Yakîn) : Clémence, expansion, masculin — donne sans compter, contient Hohmah, Hessed, Netsah',
        'Pilier gauche (Boaz) : Rigueur, concentration, féminin — structure et limite, contient Binah, Gébourah, Hod',
        'Pilier central : Équilibre, harmonie, la Voie du milieu — contient Kéther, Daath, Tiphéreth, Iésod, Malhouth',
        'L\'initié doit équilibrer les trois énergies pour atteindre la réalisation spirituelle — ni tout donner, ni tout retenir',
        'Le pilier droit correspond à la tendresse du père, le gauche à la sévérité de la mère, le central à l\'harmonie de l\'enfant',
        'Yakîn et Boaz sont les deux colonnes du Temple de Salomon — le temple intérieur que chaque homme doit construire',
        'La vie spirituelle est un équilibre dynamique entre ces trois forces — l\'excès d\'un pilier crée un déséquilibre pathologique',
        'Le pilier central est la voie royale de l\'ascension : c\'est par lui que la lumière descend et que l\'homme remonte',
      ],
      detailedContent: 'Les trois piliers de l\'Arbre de Vie représentent le ternaire fondamental qui sous-tend toute la création. Le pilier droit, appelé Yakîn (« Il établira »), est le principe masculin actif de la Clémence : il contient Hohmah (Sagesse), Hessed (Grâce) et Netsah (Victoire) — trois séphiroth qui donnent, étendent et persévèrent dans le don. Le pilier gauche, appelé Boaz (« En lui la force »), est le principe féminin passif de la Rigueur : il contient Binah (Intelligence), Gébourah (Force) et Hod (Gloire) — trois séphiroth qui structurent, limitent et formulent. Le pilier central est la voie de l\'Équilibre : il contient Kéther (Couronne), Daath (Connaissance), Tiphéreth (Beauté), Iésod (Fondement) et Malhouth (Royaume) — les séphiroth qui harmonisent les contraires. Pour Aïvanhov, ces piliers sont les deux colonnes du Temple de Salomon que chaque homme doit ériger en lui-même. L\'équilibre n\'est pas statique mais dynamique : l\'initié apprend à doser Clémence et Rigueur selon les circonstances, trouvant toujours le milieu juste du pilier central.',
      memorizationTable: [
        { label: 'Pilier droit', value: 'Yakîn — « Il établira »' },
        { label: 'Principe droit', value: 'Positif, actif, masculin, Clémence' },
        { label: 'Séphiroth droites', value: 'Hohmah, Hessed, Netsah' },
        { label: 'Pilier gauche', value: 'Boaz — « En lui la force »' },
        { label: 'Principe gauche', value: 'Négatif, passif, féminin, Rigueur' },
        { label: 'Séphiroth gauches', value: 'Binah, Gébourah, Hod' },
        { label: 'Pilier central', value: 'Équilibre, harmonie, Voie du milieu' },
        { label: 'Séphiroth centrales', value: 'Kéther, Daath, Tiphéreth, Iésod, Malhouth' },
        { label: 'Temple de Salomon', value: 'Yakîn et Boaz = colonnes du Temple' },
        { label: 'But', value: 'Équilibrer dynamiquement les trois forces' },
      ],
      practiceTip: 'Observez vos réactions quotidiennes : êtes-vous plutôt dans la Clémence (tout permettre) ou la Rigueur (tout interdire) ? Cherchez le point d\'équilibre du pilier central. Quand vous donnez, donnez avec discernement. Quand vous refusez, refusez avec amour. C\'est l\'art de la Voie du milieu.',
      connections: ['Les 10 Séphiroth (réparties sur les 3 piliers)', 'L\'Arbre de Vie (la structure complète)', 'La Lumière (qui circule entre les piliers)', 'L\'Homme (qui doit équilibrer les forces)'],
      mnemonicAids: {
        acronym: 'BDY — Boaz (Gauche/Rigueur), Droit (Central/Équilibre), Yakîn (Droit/Clémence). Ou : DGC pour Droite-Gauche-Centre : Hohmah-Hessed-Netsah (Clémence) · Binah-Gébourah-Hod (Rigueur) · Kéther-Tiphéreth-Iésod-Malhouth (Équilibre).',
        visualHook: 'Trois colonnes de temple : la gauche sombre et structurante (indigo/rouge/orange), la droite lumineuse et expansive (bleu/vert), la centrale dorée et équilibrante — comme les deux colonnes du Temple de Salomon encadrant la porte sacrée.',
        memoryPalace: 'Imaginez le Temple de Salomon. Vous entrez par le centre (pilier central, la voie royale). À votre gauche, la colonne Boaz (Rigueur) est sombre et massive. À votre droite, la colonne Yakîn (Clémence) est lumineuse et élancée. Vous marchez entre les deux, sur la voie de l\'équilibre.',
        associationChain: 'La Clémence (Yakîn, droite) donne sans compter → la Rigueur (Boaz, gauche) pose les limites → l\'Équilibre (central) harmonise les deux. Trop de Clémence mène à la licence, trop de Rigueur à la tyrannie — le pilier central est la voie de la sagesse.',
      },
      color: '#D4AF37',
      icon: Eye,
    }
  }
  if (title.includes('quatre') && title.includes('monde')) {
    return {
      essence: 'Les quatre mondes représentent les niveaux de manifestation de la réalité, du divin le plus subtil au matériel le plus dense.',
      keyPoints: [
        'Atsilouth : Monde des émanations (Divin) — la volonté pure, les séphiroth Kéther, Hohmah, Binah, l\'âme Neschamah',
        'Briah : Monde de la création (Spirituel) — l\'intellect créateur, Hessed, Gébourah, Tiphéreth, l\'âme Rouah',
        'Iétsirah : Monde de la formation (Psychique) — l\'émotion et l\'imagination, Netsah, Hod, Iésod, l\'âme Néphesch',
        'Assiah : Monde de l\'action (Matériel) — la manifestation physique, Malhouth, le corps Gouph',
        'Chaque monde est une « peau » de l\'Arbre : le même Arbre se manifeste à quatre niveaux de densité différents',
        'L\'homme possède les quatre niveaux en lui : corps (Assiah), âme-sensitive (Iétsirah), âme-intellective (Briah), esprit (Atsilouth)',
        'La prière traverse les quatre mondes : de la bouche (Assiah) au cœur (Iétsirah) à l\'intellect (Briah) à l\'esprit (Atsilouth)',
        'L\'ascension spirituelle est le mouvement inverse : de la matière (Assiah) vers l\'Esprit (Atsilouth)',
      ],
      detailedContent: 'Les quatre mondes de la Kabbale décrivent les niveaux de manifestation de la réalité, du divin le plus subtil au matériel le plus dense. Atsilouth, le monde des Émanations, est le plan divin où la volonté pure réside — les séphiroth Kéther, Hohmah et Binah y opèrent, et l\'âme correspondante est le Neschamah (l\'Esprit). Briah, le monde de la Création, est le plan spirituel de l\'intellect créateur — Hessed, Gébourah et Tiphéreth y règnent, et l\'âme est le Rouah (l\'Intellect). Iétsirah, le monde de la Formation, est le plan psychique de l\'émotion et de l\'imagination — Netsah, Hod et Iésod y travaillent, et l\'âme est le Néphesch (le Cœur). Assiah, le monde de l\'Action, est le plan matériel où Malhouth manifeste tout concrètement dans le Gouph (le Corps). Pour Aïvanhov, chaque homme contient ces quatre mondes en lui et peut apprendre à conscientiser chaque niveau. La prière est le moyen de les traverser tous, de la bouche matérielle jusqu\'à l\'esprit divin.',
      memorizationTable: [
        { label: 'Atsilouth', value: 'Émanation (Divin) — Kéther, Hohmah, Binah — Neschamah' },
        { label: 'Briah', value: 'Création (Spirituel) — Hessed, Gébourah, Tiphéreth — Rouah' },
        { label: 'Iétsirah', value: 'Formation (Psychique) — Netsah, Hod, Iésod — Néphesch' },
        { label: 'Assiah', value: 'Action (Matériel) — Malhouth — Gouph' },
        { label: 'Neschamah', value: 'Esprit (souffle divin) — Atsilouth' },
        { label: 'Rouah', value: 'Intellect (âme rationnelle) — Briah' },
        { label: 'Néphesch', value: 'Cœur (âme sensitive) — Iétsirah' },
        { label: 'Gouph', value: 'Corps (enveloppe matérielle) — Assiah' },
      ],
      practiceTip: 'Pendant la prière, prenez conscience du chemin de la lumière : vos lèvres prononcent les mots (Assiah), votre cœur ressent la dévotion (Iétsirah), votre intellect comprend le sens (Briah), votre esprit s\'unit au divin (Atsilouth). Parcourez consciemment ces quatre niveaux à chaque prière.',
      connections: ['Les 10 Séphiroth (réparties dans les 4 mondes)', 'L\'Homme (qui contient les 4 niveaux)', 'La Lumière (qui traverse les 4 mondes)', 'Les 4 Éléments (feu, air, eau, terre)'],
      mnemonicAids: {
        acronym: 'ABIA — Atsilouth (Émanation/Esprit), Briah (Création/Intellect), Iétsirah (Formation/Cœur), Assiah (Action/Corps). « De l\'A à l\'A, la lumière descend » — de l\'Esprit pur au Corps matériel.',
        visualHook: 'Quatre marches descendantes : la plus haute, blanche et diaphane (Atsilouth/Esprit) → la deuxième, bleue et créatrice (Briah/Intellect) → la troisième, verte et formatrice (Iétsirah/Cœur) → la plus basse, brune et dense (Assiah/Corps).',
        memoryPalace: 'Imaginez un escalier de 4 marches descendant du ciel vers la terre. En haut, Atsilouth (Esprit/Neschamah). Une marche plus bas, Briah (Intellect/Rouah). Encore plus bas, Iétsirah (Cœur/Néphesch). En bas, Assiah (Corps/Gouph). La prière remonte l\'escalier.',
        associationChain: 'La volonté divine (Atsilouth) → est comprise par l\'intellect (Briah) → prend forme dans l\'imagination (Iétsirah) → se manifeste dans l\'action (Assiah). Et inversement, la prière part du corps (Assiah) → monte au cœur (Iétsirah) → atteint l\'intellect (Briah) → s\'unit à l\'Esprit (Atsilouth).',
      },
      color: '#8B6914',
      icon: Globe,
    }
  }

  return {
    essence: `Le chapitre ${num} explore des enseignements essentiels de la sagesse kabbalistique, révélant les structures cachées de l'univers spirituel et leur relation avec la conscience humaine.`,
    keyPoints: [
      'Les concepts clés de ce chapitre éclairent la structure de l\'univers spirituel et sa relation avec l\'homme',
      'L\'étude attentive permet d\'intégrer ces vérités dans la vie quotidienne et la pratique méditative',
      'La pratique et la méditation approfondissent la compréhension au-delà de l\'intellect',
      'Chaque enseignement kabbalistique est à la fois une carte cosmique et un guide de transformation intérieure',
      'La Kabbale n\'est pas une philosophie abstraite mais une science spirituelle qui se vit et se pratique',
      'La clé de la compréhension est l\'expérience directe : ce que l\'on vit, on le comprend véritablement',
    ],
    detailedContent: 'Ce chapitre fait partie de l\'enseignement kabbalistique transmis par Omraam Mikhaël Aïvanhov dans son ouvrage « De l\'Homme à Dieu ». La Kabbale, tradition mystique hébraïque, propose une compréhension profonde de la structure de l\'univers et de la conscience humaine à travers le symbole de l\'Arbre de Vie. Chaque concept étudié n\'est pas une simple abstraction mais une clé de transformation intérieure qui doit être vécue et pratiquée. L\'approche d\'Aïvanhov insiste sur l\'union de la théorie et de la pratique : connaître les séphiroth intellectuellement ne suffit pas, il faut les incarner dans sa vie quotidienne par la prière, la méditation et l\'effort moral. La Kabbale est ainsi une science spirituelle complète qui allie la connaissance des mondes invisibles à l\'art de vivre consciemment dans le monde matériel.',
    memorizationTable: [
      { label: 'Source', value: 'De l\'Homme à Dieu — Omraam Mikhaël Aïvanhov' },
      { label: 'Tradition', value: 'Kabbale hébraïque' },
      { label: 'Symbole central', value: 'L\'Arbre de Vie (10 séphiroth)' },
      { label: 'Méthode', value: 'Théorie + Pratique + Expérience vécue' },
      { label: 'But', value: 'Transformation de l\'homme par la connaissance divine' },
    ],
    practiceTip: 'Relisez ce chapitre lentement, en méditant chaque concept. Puis fermez le livre et essayez de reformuler les idées clés avec vos propres mots. La véritable compréhension vient quand vous pouvez enseigner ce que vous avez appris.',
    connections: ['L\'Arbre de Vie', 'Les 10 Séphiroth', 'La Lumière divine'],
    color: '#D4AF37',
    icon: BookOpen,
  }
}
