-- ============================================================
-- Module Musculation — The Ultimate Academy
-- Run this in the Supabase SQL editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.strength_exercises (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text UNIQUE NOT NULL,
  name          text NOT NULL,
  category      text NOT NULL CHECK (category IN ('push','pull','legs','core')),
  movement      text,
  contraction   text CHECK (contraction IN ('concentrique','excentrique','isometrique','mixte')),
  equipment     text,
  instructions  text,
  coach_notes   text,
  created_at    timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.strength_plans (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  status        text DEFAULT 'pending',
  plan_data     jsonb,
  activated_at  timestamptz,
  created_at    timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.strength_completions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id        uuid REFERENCES public.strength_plans(id) ON DELETE CASCADE,
  week_number    integer,
  session_index  integer,
  resultats      jsonb,
  rpe            integer,
  comment        text,
  completed_at   timestamptz DEFAULT now(),
  UNIQUE (user_id, plan_id, week_number, session_index)
);

CREATE TABLE IF NOT EXISTS public.athlete_1rm (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id       uuid REFERENCES public.strength_exercises(id) ON DELETE CASCADE,
  tested_weight_kg  numeric NOT NULL,
  tested_reps       integer NOT NULL,
  estimated_1rm_kg  numeric NOT NULL,
  tested_at         timestamptz DEFAULT now()
);

-- Row Level Security
ALTER TABLE public.strength_exercises   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strength_plans       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strength_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athlete_1rm          ENABLE ROW LEVEL SECURITY;

-- Bibliothèque d'exercices : lecture ouverte à tout utilisateur connecté (catalogue partagé),
-- écriture réservée au coach via la clé de service côté serveur (bypass RLS, pas de policy INSERT/UPDATE/DELETE ici)
CREATE POLICY "Authenticated read exercises" ON public.strength_exercises
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Plans musculation : l'athlète lit seulement le/les siens ; le coach lit/écrit tout
-- (même convention que "Coach plans all" sur training_plans dans schema.sql)
CREATE POLICY "Own strength plan read" ON public.strength_plans
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Coach strength plans all" ON public.strength_plans
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'coach')
  );

-- Complétions : l'athlète lit/écrit ses propres séances validées ; le coach lit tout
CREATE POLICY "Own strength completions all" ON public.strength_completions
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Coach strength completions read" ON public.strength_completions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'coach')
  );

-- 1RM : l'athlète lit/écrit ses propres tests ; le coach lit tout (pour afficher les
-- charges calculées côté fiche athlète)
CREATE POLICY "Own 1rm all" ON public.athlete_1rm
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Coach 1rm read" ON public.athlete_1rm
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'coach')
  );

-- ============================================================
-- Seed — bibliothèque de départ (~28 exercices)
-- ============================================================

INSERT INTO public.strength_exercises (code, name, category, movement, contraction, equipment, instructions, coach_notes) VALUES
-- PUSH
('PUSH-01', 'Développé couché barre', 'push', 'press horizontal', 'concentrique', 'Barre', 'Allongé sur le banc, barre descendue au contact de la poitrine puis poussée jusqu''à extension complète des bras.', 'Le mouvement de référence pour la force sur le haut du corps en push. Garde les omoplates serrées et les pieds ancrés au sol.'),
('PUSH-02', 'Développé militaire haltères', 'push', 'press vertical', 'concentrique', 'Haltères', 'Debout ou assis, haltères aux épaules, poussée verticale jusqu''à extension complète au-dessus de la tête.', 'Sollicite fortement les épaules et le gainage pour stabiliser la charge au-dessus de la tête.'),
('PUSH-03', 'Dips entre bancs', 'push', 'press horizontal/vertical', 'mixte', 'Poids du corps', 'Bras tendus en appui, descente contrôlée jusqu''à un angle de 90° au coude, puis poussée jusqu''à extension complète.', 'Excellent exercice push au poids du corps — ajouter une charge au bassin pour progresser.'),
('PUSH-04', 'Pompes lestées', 'push', 'press horizontal', 'concentrique', 'Poids du corps / gilet lesté', 'Pompes classiques, corps aligné de la tête aux talons, descente jusqu''au contact proche du sol.', 'Version chargée des pompes classiques pour continuer à progresser en force une fois le poids du corps maîtrisé.'),
('PUSH-05', 'Développé incliné haltères', 'push', 'press horizontal incliné', 'concentrique', 'Haltères', 'Banc incliné à 30-45°, poussée des haltères jusqu''à extension complète au-dessus des épaules.', 'Cible davantage le haut des pectoraux que le développé couché classique.'),
('PUSH-06', 'Pompes excentriques lentes', 'push', 'press horizontal', 'excentrique', 'Poids du corps', 'Descente contrôlée sur 4-5 secondes jusqu''au sol, puis remontée normale.', 'Travail excentrique pur pour construire la force de contrôle et limiter les douleurs articulaires à l''épaule.'),
('PUSH-07', 'Extension triceps à la poulie', 'push', 'extension du coude', 'concentrique', 'Poulie/Élastique', 'Coudes fixes au corps, extension complète des avant-bras vers le bas.', 'Travail d''isolation complémentaire, utile en fin de séance push.'),
('PUSH-08', 'Pike push-up', 'push', 'press vertical', 'concentrique', 'Poids du corps', 'Position en V inversé, descente de la tête vers le sol entre les mains, poussée jusqu''à extension.', 'Bonne transition vers le développé militaire pour qui n''a pas encore de charge suffisante en poids du corps.'),

-- PULL
('PULL-01', 'Tirage horizontal barre/poulie', 'pull', 'traction horizontale', 'concentrique', 'Barre/Poulie', 'Tirage de la charge vers le buste, coudes proches du corps, omoplates serrées en fin de mouvement.', 'Mouvement de référence pour le dos en épaisseur — essentiel pour équilibrer le volume push.'),
('PULL-02', 'Tractions pronation', 'pull', 'traction verticale', 'concentrique', 'Poids du corps', 'Suspendu à la barre, tirage du corps jusqu''au menton au-dessus de la barre, puis descente contrôlée.', 'Exercice pull de référence — travailler la version assistée ou négative si le poids du corps n''est pas encore maîtrisé.'),
('PULL-03', 'Rowing haltère unilatéral', 'pull', 'traction horizontale', 'concentrique', 'Haltère', 'Un genou et une main en appui sur le banc, tirage de l''haltère vers la hanche, coude proche du corps.', 'Permet de travailler chaque côté indépendamment et de corriger les déséquilibres.'),
('PULL-04', 'Soulevé de terre roumain (RDL)', 'pull', 'hinge', 'excentrique', 'Barre/Haltères', 'Jambes quasi tendues, descente de la charge le long des jambes en poussant les hanches en arrière, remontée par les ischios/fessiers.', 'Travail excentrique clé pour les ischio-jambiers — très utile en complément d''un plan course pour la prévention de blessure.'),
('PULL-05', 'Face pull à la poulie', 'pull', 'traction horizontale haute', 'concentrique', 'Poulie/Élastique', 'Tirage de la corde vers le visage, coudes hauts, rotation externe des épaules en fin de mouvement.', 'Essentiel pour la santé des épaules, surtout en complément de beaucoup de travail push.'),
('PULL-06', 'Tractions négatives', 'pull', 'traction verticale', 'excentrique', 'Poids du corps', 'Départ en haut de la traction (menton au-dessus de la barre), descente la plus lente possible.', 'Construit la force nécessaire pour accéder aux tractions complètes.'),
('PULL-07', 'Shrugs haltères', 'pull', 'élévation des épaules', 'concentrique', 'Haltères', 'Haltères le long du corps, élévation des épaules vers les oreilles, légère pause en haut.', 'Travail d''isolation des trapèzes, complémentaire au tirage et aux tractions.'),
('PULL-08', 'Superman isométrique', 'pull', 'extension lombaire', 'isometrique', 'Poids du corps', 'Allongé sur le ventre, bras et jambes tendus légèrement surélevés, maintien de la position.', 'Renforce la chaîne postérieure basse — bon complément au RDL pour la santé lombaire.'),

-- LEGS
('LEGS-01', 'Squat arrière barre', 'legs', 'squat', 'concentrique', 'Barre', 'Barre sur le haut du dos, descente jusqu''à cuisses parallèles au sol minimum, remontée par les jambes.', 'Mouvement de référence pour la force des jambes — base de toute progression en squat.'),
('LEGS-02', 'Soulevé de terre conventionnel', 'legs', 'hinge', 'concentrique', 'Barre', 'Barre au sol, dos neutre, extension complète des hanches et des genoux jusqu''à la position debout.', 'Mouvement polyarticulaire majeur, sollicite l''ensemble de la chaîne postérieure et les jambes.'),
('LEGS-03', 'Fentes bulgares', 'legs', 'squat unilatéral', 'concentrique', 'Haltères/Banc', 'Pied arrière surélevé sur un banc, descente du genou avant jusqu''à un angle de 90°, remontée par la jambe avant.', 'Excellent pour corriger les déséquilibres entre les deux jambes, très utilisé en complément course à pied.'),
('LEGS-04', 'Squat excentrique 5 secondes', 'legs', 'squat', 'excentrique', 'Barre/Poids du corps', 'Descente contrôlée sur 5 secondes jusqu''en position basse, remontée normale.', 'Travail excentrique spécifique pour la santé du genou — utile en prévention du syndrome fémoro-patellaire.'),
('LEGS-05', 'Presse à cuisses', 'legs', 'squat guidé', 'concentrique', 'Machine', 'Assis sur la machine, poussée de la plateforme jusqu''à extension quasi complète des jambes.', 'Permet de charger lourd en sécurité, bonne alternative au squat libre en début de programme.'),
('LEGS-06', 'Hip thrust barre', 'legs', 'hinge', 'concentrique', 'Barre', 'Épaules au sol/sur un banc, barre sur les hanches, extension complète des hanches jusqu''à alignement du corps.', 'Isolation des fessiers la plus efficace — complémentaire au squat et au soulevé de terre.'),
('LEGS-07', 'Wall sit', 'legs', 'squat statique', 'isometrique', 'Poids du corps', 'Dos contre un mur, cuisses parallèles au sol comme en position assise, maintien de la position.', 'Travail isométrique pur pour l''endurance musculaire des quadriceps.'),
('LEGS-08', 'Nordic curl', 'legs', 'flexion du genou', 'excentrique', 'Poids du corps/Partenaire', 'Genoux fixés au sol, descente du buste vers l''avant le plus lentement possible en résistant avec les ischios.', 'Référence du travail excentrique des ischio-jambiers pour la prévention des claquages.'),

-- CORE
('CORE-01', 'Planche', 'core', 'anti-extension', 'isometrique', 'Poids du corps', 'Appui sur les avant-bras et les pieds, corps aligné de la tête aux talons, maintien de la position.', 'Le gainage de référence — vérifier l''absence de cambrure lombaire pendant tout le maintien.'),
('CORE-02', 'Planche latérale', 'core', 'anti-flexion latérale', 'isometrique', 'Poids du corps', 'Appui sur un avant-bras et le côté du pied, corps aligné, maintien de la position, bassin ne touche pas le sol.', 'Travaille les obliques et la stabilité latérale du tronc.'),
('CORE-03', 'Ab wheel', 'core', 'anti-extension', 'excentrique', 'Roue abdominale', 'Genoux au sol, roulement vers l''avant en contrôlant la descente, puis retour par la contraction abdominale.', 'Exercice avancé — très exigeant en excentrique sur le grand droit de l''abdomen.'),
('CORE-04', 'Dead bug', 'core', 'anti-extension / dissociation', 'concentrique', 'Poids du corps', 'Allongé sur le dos, bras et jambes en l''air, extension alternée d''un bras et de la jambe opposée en gardant le dos plaqué au sol.', 'Excellent exercice d''initiation au gainage pour apprendre à dissocier le mouvement des membres du tronc.');
