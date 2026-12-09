#!/usr/bin/env python3
"""Builds index.html and assets/i18n.js from one place.

Every visible string is written once here, in English and French.
Run:  python3 tools/build.py
"""
import json, os, html as H

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FR = {}
_n = [0]


def key():
    _n[0] += 1
    return 'k%d' % _n[0]


def t(tag, en, fr, cls='', attrs=''):
    """An element whose text switches language."""
    k = key()
    FR[k] = fr
    kind = 'data-i18n-html' if '<' in en else 'data-i18n'
    c = ' class="%s"' % cls if cls else ''
    a = ' ' + attrs if attrs else ''
    return '<%s%s %s="%s"%s>%s</%s>' % (tag, c, kind, k, a, en, tag)


def s(en, fr, cls=''):
    return t('span', en, fr, cls)


def attr(name, en, fr):
    """An attribute that switches language, e.g. aria-label or alt."""
    k = key()
    FR[k] = fr
    return '%s="%s" data-i18n-%s="%s"' % (name, H.escape(en), name, k)


ARROW = '<svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg>'
EXT = '<svg class="ic" aria-hidden="true"><use href="#i-ext"/></svg>'
PLUS = '<svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg>'
EMAIL = 'mailto:Hamza@ghouzlani.com'

# ================================================================ header
nav = [('path', 'International', 'International'), ('projects', 'Projects', 'Projets'),
       ('experience', 'Experience', 'Expérience'), ('education', 'Education', 'Formation'),
       ('credentials', 'Credentials', 'Certifications'), ('contact', 'Contact', 'Contact')]
nav_html = ''.join('<a href="#%s">%s</a>' % (i, s(en, fr)) for i, en, fr in nav)

header = f'''
<a class="skip" href="#main">{s('Skip to content', 'Aller au contenu')}</a>
<header class="hdr" id="hdr">
  <div class="wrap hdr__in">
    <a class="brand" href="#top" {attr('aria-label', 'Hamza Ghouzlani, back to top', 'Hamza Ghouzlani, retour en haut')}><span class="brand__mono" aria-hidden="true">HG</span><span class="brand__name">Hamza Ghouzlani</span></a>
    <nav class="nav" {attr('aria-label', 'Main navigation', 'Navigation principale')}>{nav_html}</nav>
    <div class="hdr__tools">
      <button type="button" class="tool" id="lang-btn" {attr('aria-label', 'Lire en français', 'Read in English')}>{s('FR', 'EN')}</button>
      <button type="button" class="tool" id="theme-btn" aria-label="Switch to dark mode"><svg class="ic ic--moon" aria-hidden="true"><use href="#i-moon"/></svg><svg class="ic ic--sun" aria-hidden="true"><use href="#i-sun"/></svg></button>
      <a class="btn btn--ink btn--sm hdr__cta" href="{EMAIL}">{s('Email Hamza', 'Écrire à Hamza')}</a>
      <button type="button" class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="mnav"><span class="sr-only">Menu</span><i></i><i></i></button>
    </div>
  </div>
  <div class="progress" aria-hidden="true"><span id="progress"></span></div>
</header>
<div class="mnav" id="mnav" hidden>
  <nav class="wrap mnav__in" {attr('aria-label', 'Main navigation', 'Navigation principale')}>{''.join('<a href="#%s"><small>0%d</small>%s</a>' % (i, k + 1, s(en, fr)) for k, (i, en, fr) in enumerate(nav))}</nav>
</div>
'''

# ================================================================ hero
glance = [('Now', 'Aujourd’hui', 'DUT Banking, Finance and Insurance', 'DUT Banque, Finance et Assurance', 'EST Casablanca · second year', 'EST Casablanca · deuxième année'),
          ('Before', 'Avant', 'Software engineering', 'Génie logiciel', 'China University of Petroleum · 2024–2025', 'China University of Petroleum · 2024–2025'),
          ('Building', 'En parallèle', 'BillQuiry LLC', 'BillQuiry LLC', 'Founder · digital studio', 'Fondateur · studio numérique')]
glance_html = ''.join(f'''<div class="glance__item" data-reveal><span class="glance__n">0{k + 1}</span>{t('p', a, b, 'kicker')}{t('p', c, d, 'glance__t')}{t('p', e, f, 'glance__d')}</div>''' for k, (a, b, c, d, e, f) in enumerate(glance))

focus = [('Finance', 'Finance'), ('Teaching', 'Enseignement'), ('Building', 'Création'),
         ('Entrepreneurship', 'Entrepreneuriat'), ('Digital products', 'Produits numériques'), ('Languages', 'Langues')]
mq_group = ''.join(f'<span class="mq__w">{s(en, fr)}</span><i aria-hidden="true"></i>' for en, fr in focus)

# the trajectory chart: three stops of the real path, shown as you move along the line
stops = [('2024 · Casablanca', '2024 · Casablanca', 'Scientific baccalaureate', 'Baccalauréat scientifique'),
         ('2024–2025 · Qingdao', '2024–2025 · Qingdao', 'Software engineering', 'Génie logiciel'),
         ('2025 → · Casablanca', 'Depuis 2025 · Casablanca', 'Finance studies &amp; BillQuiry', 'Études de finance et BillQuiry')]
stops_html = ''.join(f'<span class="bc__stop" data-stop="{k}">{s(a, b, "bc__when")}{s(c, d, "bc__what")}</span>' for k, (a, b, c, d) in enumerate(stops))

hero = f'''
<section class="hero" id="top">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      {t('p', 'Hamza Ghouzlani · Casablanca', 'Hamza Ghouzlani · Casablanca', 'kicker hero__kicker')}
      {t('h1', 'Finance student <span class="ln">&amp; hybrid</span> <em>entrepreneur</em>', 'Étudiant en finance <span class="ln">et entrepreneur</span> <em>hybride</em>', 'hero__title', 'id="hero-title"')}
      {t('p', 'I study Banking, Finance and Insurance at EST Casablanca, with a background in software engineering in China. I build digital tools for students and am developing my skills in financial data, risk and credit analysis.', 'Étudiant en DUT Banque, Finance et Assurance à l’EST Casablanca, après un an de génie logiciel en Chine. Je développe des outils numériques pour les étudiants et mes compétences en analyse financière, risque et crédit.', 'lead hero__lead', 'data-intro')}
      <div class="hero__actions" data-intro>
        <a class="btn btn--ink" href="{EMAIL}" data-magnetic>{s('Email Hamza', 'Écrire à Hamza')}{ARROW}</a>
        <a class="btn btn--line" href="#projects">{s('See my projects', 'Voir mes projets')}</a>
        <a class="link" href="#experience">{s('Professional profile', 'Mon profil professionnel')}</a>
      </div>
    </div>

    <div class="board" id="board">
      <div class="bchart" id="bchart" data-depth="0.5">
        <div class="bchart__head">
          <div>{t('p', 'Trajectory', 'Parcours', 'bchart__k')}{t('p', 'Finance × technology', 'Finance × technologie', 'bchart__t')}</div>
          <span class="bchart__live" aria-hidden="true"><i></i>{s('Live', 'En cours')}</span>
        </div>
        <div class="bchart__plot">
          <svg viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="bc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9B57A" stop-opacity=".42"/><stop offset="1" stop-color="#D9B57A" stop-opacity="0"/></linearGradient></defs>
            <g class="bchart__grid"><path d="M0 45H400M0 90H400M0 135H400"/><path d="M133 0V180M266 0V180"/></g>
            <path class="bchart__area" id="bc-area" d="M0 150C30 148 50 132 80 134S120 118 140 112 175 120 200 98 240 80 262 84 300 58 322 52 362 30 400 18V180H0Z"/>
            <path class="bchart__line" id="bc-line" d="M0 150C30 148 50 132 80 134S120 118 140 112 175 120 200 98 240 80 262 84 300 58 322 52 362 30 400 18"/>
            <line class="bchart__cross" id="bc-cross" x1="0" x2="0" y1="0" y2="180"/>
          </svg>
          <span class="bchart__dot" id="bc-dot" aria-hidden="true"></span>
          <div class="bchart__tip" id="bc-tip" aria-hidden="true">{stops_html}</div>
        </div>
        <div class="bchart__axis" aria-hidden="true"><span>2024</span><span>2025</span><span>2026</span></div>
      </div>
      <a class="venture venture--bq" href="#p-bq" data-depth="1.3"><span class="venture__mark">BQ</span><span class="venture__txt"><b>BillQuiry LLC</b>{s('Digital studio · Founder', 'Studio numérique · Fondateur')}</span>{ARROW}</a>
      <a class="venture venture--bfa" href="#p-bfa" data-depth="1.8"><span class="venture__mark">S</span><span class="venture__txt"><b>Study BFA</b>{s('Learning platform', 'Plateforme d’apprentissage')}</span>{ARROW}</a>
      <a class="venture venture--teach" href="#p-teach" data-depth="1"><span class="venture__mark">T</span><span class="venture__txt"><b>The Teacher</b>{s('English lessons', 'Cours d’anglais')}</span>{ARROW}</a>
      <div class="badge" id="badge" aria-hidden="true">
        <svg viewBox="0 0 120 120"><defs><path id="badge-c" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#badge-c">FINANCE · TECHNOLOGY · EDUCATION · </textPath></text></svg>
        <span>HG</span>
      </div>
    </div>
  </div>
  <div class="wrap">
    <div class="glance">
      {t('p', 'Profile at a glance', 'Profil en bref', 'kicker glance__head', 'data-reveal')}
      <div class="glance__row">{glance_html}</div>
    </div>
  </div>
</section>
<div class="mq" aria-hidden="true"><div class="mq__track"><div class="mq__group">{mq_group}</div><div class="mq__group">{mq_group}</div></div></div>
'''


def shead(num, id_, en, fr, lead_en=None, lead_fr=None):
    lead = t('p', lead_en, lead_fr, 'lead', 'data-reveal') if lead_en else ''
    return f'''<header class="shead"><span class="shead__num" aria-hidden="true">{num}</span><div>{t('h2', en, fr, 'h2', 'id="%s-title" data-split' % id_)}{lead}</div></header>'''


# ================================================================ path (kept as it was)
chapters = [
    ('2024 · Casablanca', '2024 · Casablanca', 'Scientific baccalaureate', 'Baccalauréat scientifique',
     'Physics and Chemistry at Oum Elbanine High School, graduated in 2024.', 'Sciences Physiques et Chimiques au lycée Oum Elbanine, diplômé en 2024.',
     'casablanca-rooftops', 'Rooftops of central Casablanca with the old clock tower at golden hour', 'Les toits du centre de Casablanca et l’ancienne tour de l’horloge au coucher du soleil'),
    ('2024–2025 · Qingdao, China', '2024–2025 · Qingdao, Chine', 'Software engineering', 'Génie logiciel',
     'One year at China University of Petroleum (East China), where I also helped more than 20 newly arrived Moroccan students settle in.', 'Un an à la China University of Petroleum (East China), où j’ai aussi accompagné plus de 20 étudiants marocains nouvellement arrivés.',
     'qingdao', 'The Qingdao waterfront at Fushan Bay on a clear day', 'Le front de mer de Qingdao, baie de Fushan, par temps clair'),
    ('2025 to now · Casablanca', 'Depuis 2025 · Casablanca', 'Banking, finance and insurance', 'Banque, finance et assurance',
     'Second year of the DUT at EST Casablanca, Hassan II University, while I build Study BFA.', 'Deuxième année de DUT à l’EST Casablanca, Université Hassan II, tout en développant Study BFA.',
     'casablanca-sunrise', 'Casablanca at sunrise, with the Hassan II Mosque on the coast', 'Casablanca au lever du soleil, avec la mosquée Hassan II sur la côte'),
]
ch_media = ch_text = ''
for k, (w1, w2, ti1, ti2, b1, b2, img, a1, a2) in enumerate(chapters):
    h = 853 if k == 0 else 720
    ch_media += f'<img class="ch-img{" is-on" if k == 0 else ""}" data-i="{k}" src="assets/img/{img}.webp" width="1280" height="{h}" loading="{"eager" if k == 0 else "lazy"}" decoding="async" {attr("alt", a1, a2)}>'
    ch_text += f'''<article class="ch" data-i="{k}">
        <img class="ch__img" src="assets/img/{img}.webp" width="1280" height="{h}" loading="lazy" decoding="async" alt="">
        <p class="kicker"><span class="ch__n">0{k + 1}</span> · {s(w1, w2)}</p>
        {t('h3', ti1, ti2, 'h3')}
        {t('p', b1, b2)}
      </article>'''

path = f'''
<section class="section" id="path" aria-labelledby="path-title">
  <div class="wrap">{shead('I.', 'path', 'International exposure', 'Expérience internationale', 'Studying in Morocco and China gave me an international perspective, combining technical skills, cultural adaptability and a growing interest in finance.', 'Mes études au Maroc et en Chine m’ont apporté une ouverture internationale, des compétences techniques et une capacité d’adaptation culturelle, au service de mon intérêt pour la finance.')}</div>
  <div class="wrap chapters" id="chapters">
    <div class="chapters__text">{ch_text}</div>
    <div class="chapters__media">
      <div class="chapters__stage" id="ch-stage">{ch_media}<div class="chapters__count" aria-hidden="true"><span id="ch-count">01</span> / 03</div></div>
      <ol class="route" aria-hidden="true"><li class="is-on">Casablanca</li><li>Qingdao</li><li>Casablanca</li><span class="route__bar"><span id="route-bar"></span></span></ol>
    </div>
  </div>
</section>
'''

# ================================================================ projects
kinds = [('Landing page', 'Landing page'), ('Learning platform', 'Plateforme d’apprentissage'), ('Portfolio', 'Portfolio'), ('Web app', 'Application web')]
bq_tabs = ''.join(f'<button type="button" class="bqb__tab{" is-on" if k == 0 else ""}" data-i="{k}">{s(en, fr)}</button>' for k, (en, fr) in enumerate(kinds))

res = [('Course summary', 'Résumé de cours'), ('PDF revision sheet', 'Fiche PDF'), ('Interactive quiz', 'Quiz interactif'),
       ('Flashcards', 'Flashcards'), ('Mind map', 'Carte mentale'), ('Video summary', 'Résumé vidéo')]
res_html = ''.join(f'<li class="bfa__res"><i aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></i>{s(en, fr)}</li>' for en, fr in res)
crumbs = ''.join(f'<span class="bfa__crumb">{s(en, fr)}</span>' for en, fr in [('Semester', 'Semestre'), ('Subject', 'Matière'), ('Chapter', 'Chapitre')])

steps = [('Catalogue', 'Catalogue'), ('Customers', 'Clients'), ('Discounts', 'Remises'), ('VAT', 'TVA'), ('Invoice', 'Facture'),
         ('Delivery', 'Livraison'), ('Payment', 'Paiement'), ('Receivables', 'Créances')]
steps_html = ''.join(f'<li class="flow__step"><span class="flow__n">{k + 1}</span>{s(en, fr)}</li>' for k, (en, fr) in enumerate(steps))

periods = [('Product', 'Produit'), ('Budgets', 'Budgets'), ('Sales decisions', 'Décisions commerciales'), ('Accounting', 'Comptabilité'), ('Performance review', 'Évaluation de la performance')]
periods_html = ''.join(f'<li class="sim__p"><span class="sim__k">P{k + 1}</span>{s(en, fr)}</li>' for k, (en, fr) in enumerate(periods))
depts = [('Executive', 'Générale'), ('Finance', 'Financière'), ('Marketing', 'Marketing'), ('Health &amp; safety', 'Santé et sécurité'), ('Operations', 'Opérations')]
depts_html = ''.join(f'<span class="rw__d" style="--i:{k}">{s(en, fr)}</span>' for k, (en, fr) in enumerate(depts))

acad = [
    ('baraka', 'Academic project · AI course · In progress', 'Projet académique · Cours d’IA · En cours', 'Grossiste Al Baraka', 'Grossiste Al Baraka',
     'An academic prototype for managing a fictional wholesaler. It connects order validation, discounts, VAT, invoicing, delivery, payments and receivables through role-based interfaces and a sales dashboard.',
     'Un prototype académique de gestion d’un grossiste fictif : validation des commandes, remises, TVA, facturation, livraison, paiements et créances, avec des interfaces par rôle et un tableau de bord commercial.',
     f'''<a class="btn btn--ink btn--sm" href="https://studybfa.org/test/demo.html" target="_blank" rel="noopener">{s('Explore live demo', 'Explorer la démo interactive')}{EXT}</a>{t('span', 'Every role, with sample data. No account required.', 'Tous les rôles, avec des données fictives. Aucun compte requis.', 'acp__note')}''',
     f'''<div class="flow" id="flow"><div class="flow__head"><span class="flow__dot"></span><span id="flow-label">Catalogue</span><span class="flow__k"><span id="flow-k">1</span> / 8</span></div><ol class="flow__grid">{steps_html}</ol><div class="flow__track"><span id="flow-bar"></span></div></div>'''),
    ('pfe', 'Second year · in progress', 'Deuxième année · en cours', 'Final-year project on sports club management', 'Projet de fin d’études sur le management des clubs sportifs',
     'Research in progress on the legal, accounting and tax frameworks of Moroccan sports clubs, compared with France, England and Spain.',
     'Recherche en cours sur les cadres juridique, comptable et fiscal des clubs sportifs marocains, comparés à ceux de la France, de l’Angleterre et de l’Espagne.',
     '',
     f'''<div class="cmp" id="cmp">
          <svg class="cmp__lines" viewBox="0 0 400 260" aria-hidden="true"><path d="M200 140L70 60"/><path d="M200 140L330 60"/><path d="M200 140L200 236"/></svg>
          <span class="cmp__node cmp__node--main" style="left:50%;top:54%">{s('Morocco', 'Maroc')}</span>
          <span class="cmp__node" style="left:17.5%;top:23%">France</span>
          <span class="cmp__node" style="left:82.5%;top:23%">{s('England', 'Angleterre')}</span>
          <span class="cmp__node" style="left:50%;top:91%">{s('Spain', 'Espagne')}</span>
          <div class="cmp__lenses">{s('Legal', 'Juridique')}{s('Accounting', 'Comptable')}{s('Tax', 'Fiscal')}</div>
        </div>'''),
    ('rosewood', 'Second year', 'Deuxième année', 'Crisis management simulation, in English', 'Simulation de gestion de crise, en anglais',
     'Running the fictional Rosewood Hotel through an Ebola outbreak during AFCON, across five departments: executive, finance, marketing, health and safety, operations.',
     'Gérer l’hôtel fictif Rosewood pendant la CAN après une épidémie d’Ebola, avec cinq directions : générale, financière, marketing, santé et sécurité, opérations.',
     f'''<button type="button" class="btn btn--ink btn--sm" id="deck-open" aria-haspopup="dialog">{s('View presentation', 'Voir la présentation')}{ARROW}</button>''',
     f'''<button type="button" class="rw" id="deck-open-2" aria-haspopup="dialog" {attr('aria-label', 'Open the Rosewood Hotel presentation', 'Ouvrir la présentation Rosewood Hotel')}>
          <span class="rw__fan"><img src="assets/slides/rosewood-09.webp" alt="" loading="lazy"><img src="assets/slides/rosewood-07.webp" alt="" loading="lazy"><img src="assets/slides/rosewood-01.webp" alt="" loading="lazy"></span>
          <span class="rw__depts" aria-hidden="true">{depts_html}</span>
        </button>'''),
    ('sim', 'First year', 'Première année', 'Business management simulation', 'Simulation de gestion d’entreprise',
     'Creating and running a fictional company over five periods: product, budgets, sales decisions, accounting and a performance review.',
     'Créer et diriger une entreprise fictive pendant cinq périodes : produit, budgets, décisions commerciales, comptabilité et évaluation de la performance.',
     '',
     f'''<div class="sim" id="sim"><ol class="sim__line">{periods_html}</ol><div class="sim__track"><span id="sim-bar"></span></div><div class="sim__bars" aria-hidden="true"><i style="--h:.34"></i><i style="--h:.52"></i><i style="--h:.46"></i><i style="--h:.7"></i><i style="--h:.88"></i></div></div>'''),
]
acad_tabs = ''
acad_panes = ''
for k, (id_, w1, w2, t1, t2, b1, b2, action, visual) in enumerate(acad):
    acad_tabs += f'''<button type="button" class="acp__tab{" is-on" if k == 0 else ""}" role="tab" id="act-{id_}" aria-controls="acp-{id_}" aria-selected="{"true" if k == 0 else "false"}" data-i="{k}"><span class="acp__n">0{k + 1}</span><span class="acp__tt">{s(t1, t2)}</span>{t('span', w1, w2, 'acp__w')}<span class="acp__prog" aria-hidden="true"></span></button>'''
    acad_panes += f'''<div class="acp__pane" id="acp-{id_}" role="tabpanel" aria-labelledby="act-{id_}" data-i="{k}"{"" if k == 0 else " hidden"}>
        <div class="acp__visual">{visual}</div>
        <div class="acp__copy">{t('p', w1, w2, 'kicker')}{t('h4', t1, t2, 'h4')}{t('p', b1, b2)}<div class="acp__act">{action}</div></div>
      </div>'''

projects = f'''
<section class="section" id="projects" aria-labelledby="projects-title">
  <div class="wrap">
    {shead('II.', 'projects', 'Selected projects', 'Projets sélectionnés', 'From independent digital products to academic case studies, these projects show how I apply what I learn.', 'Des projets numériques indépendants aux études de cas académiques, je mets en pratique mes connaissances.')}

    <div class="subhead" data-reveal><span class="subhead__n">A</span>{t('h3', 'Personal projects', 'Projets personnels', 'subhead__t')}<span class="subhead__c">03</span></div>

    <article class="bq" id="p-bq">
      <div class="bq__copy">
        {t('p', 'Main company · Founder', 'Entreprise principale · Fondateur', 'kicker')}
        <h3 class="bq__title">BillQuiry <span>LLC</span></h3>
        {t('p', 'The company behind my digital work: a studio that designs and builds landing pages, learning platforms, portfolios and web apps for businesses, educators and creators.', 'La société qui porte mes projets numériques : un studio qui conçoit et développe des landing pages, des plateformes d’apprentissage, des portfolios et des applications web pour les entreprises, les enseignants et les créateurs.')}
        <a class="btn btn--gold" href="https://billquiry.com" target="_blank" rel="noopener" data-magnetic>{s('Visit billquiry.com', 'Visiter billquiry.com')}{EXT}</a>
      </div>
      <div class="bqb" id="bqb" aria-hidden="true">
        <div class="bqb__tabs">{bq_tabs}</div>
        <div class="bqb__win">
          <div class="bqb__bar"><i></i><i></i><i></i><span>yourbusiness.com</span></div>
          <div class="bqb__view">
            <div class="bqs bqs--land is-on"><div class="bqs__nav"><b></b><span></span><span></span><span></span><em></em></div><div class="bqs__hero"><div><p class="bqs__h"></p><p class="bqs__h bqs__h--s"></p><span class="bqs__l"></span><span class="bqs__l bqs__l--s"></span><span class="bqs__btn"></span></div><div class="bqs__img"></div></div></div>
            <div class="bqs bqs--learn"><div class="bqs__video"><span class="bqs__play"></span><span class="bqs__vbar"><i></i></span></div><ul class="bqs__list"><li></li><li></li><li></li></ul></div>
            <div class="bqs bqs--folio"><i></i><i></i><i></i><i></i><i></i><i></i></div>
            <div class="bqs bqs--app"><div class="bqs__kpis"><i></i><i></i><i></i></div><div class="bqs__chart"><i style="--h:.4"></i><i style="--h:.62"></i><i style="--h:.5"></i><i style="--h:.78"></i><i style="--h:.66"></i><i style="--h:.92"></i><i style="--h:.8"></i></div></div>
          </div>
        </div>
      </div>
    </article>

    <div class="pp">
      <article class="pcard pcard--bfa" id="p-bfa">
        <div class="pcard__demo" aria-hidden="true">
          <div class="win bfa" id="bfa">
            <div class="win__bar"><i></i><i></i><i></i><span>studybfa.org</span></div>
            <div class="bfa__view">
              <div class="bfa__top"><div class="bfa__crumbs">{crumbs}</div>{t('span', 'Updated every month', 'Mis à jour chaque mois', 'bfa__upd')}</div>
              <ul class="bfa__grid">{res_html}</ul>
              <div class="bfa__extras">{t('span', 'Dark mode', 'Mode sombre', 'bfa__chip bfa__chip--dark')}{t('span', 'Works on phones', 'Adapté au mobile', 'bfa__chip')}</div>
            </div>
          </div>
        </div>
        <div class="pcard__copy">
          {t('p', 'Personal project · Founder and developer', 'Projet personnel · Fondateur et développeur', 'kicker')}
          <h3 class="h3">Study BFA</h3>
          {t('p', 'I founded Study BFA to make finance courses easier to explore and revise. Students can find structured notes, quizzes, flashcards, mind maps and video summaries, and prepare for bachelor’s admission exams.', 'J’ai fondé Study BFA pour faciliter la découverte et la révision des cours de finance. La plateforme réunit des fiches, quiz, flashcards, cartes mentales et vidéos, ainsi que des ressources pour préparer les concours de licence.')}
          <details class="more"><summary>{s('My role', 'Mon rôle')}{PLUS}</summary>{t('p', 'Content organisation, website development, deployment and maintenance using GitHub, Cloudflare Pages, Vimeo and AI-assisted tools.', 'Organisation du contenu, développement, déploiement et maintenance avec GitHub, Cloudflare Pages, Vimeo et des outils assistés par IA.')}</details>
          <a class="btn btn--ink btn--sm" href="https://studybfa.org" target="_blank" rel="noopener">{s('Visit studybfa.org', 'Visiter studybfa.org')}{EXT}</a>
        </div>
      </article>

      <article class="pcard pcard--teach" id="p-teach">
        <div class="pcard__demo">
          <div class="teach" id="teach">
            {t('p', 'Teaching approach', 'L’approche pédagogique', 'kicker')}
            {t('p', 'English for real life.', 'Un anglais utile, au quotidien.', 'teach__q', 'id="teach-q"')}
            <div class="chips teach__chips">{s('Online', 'En ligne')}{s('In person', 'En présentiel')}{s('Business English', 'Anglais professionnel')}</div>
          </div>
        </div>
        <div class="pcard__copy">
          {t('p', 'Personal project · Live website', 'Projet personnel · Site en ligne', 'kicker')}
          <h3 class="h3">The Teacher</h3>
          {t('p', 'An English tutoring website offering personalised online and in-person lessons.', 'Un site de cours d’anglais en ligne et en présentiel, créé pour proposer un accompagnement personnalisé aux apprenants.')}
          <details class="more"><summary>{s('My role', 'Mon rôle')}{PLUS}</summary>{t('p', 'Website design, development, content and service launch. Level-based lessons, conversation practice and Business English, informed by my international experience and TEFL training.', 'Conception du site, développement, contenu et lancement du service. Cours adaptés au niveau, pratique de la conversation et anglais professionnel, dans une démarche inspirée de mon expérience internationale et de ma formation TEFL.')}</details>
          <a class="btn btn--ink btn--sm" href="https://theteacher.ma" target="_blank" rel="noopener">{s('Visit theteacher.ma', 'Visiter theteacher.ma')}{EXT}</a>
        </div>
      </article>
    </div>

    <div class="subhead subhead--b" data-reveal><span class="subhead__n">B</span>{t('h3', 'Academic projects', 'Projets académiques', 'subhead__t')}<span class="subhead__c">04</span></div>
    <div class="acp" id="acp">
      <div class="acp__tabs" role="tablist" {attr('aria-label', 'Academic projects', 'Projets académiques')}>{acad_tabs}</div>
      <div class="acp__stage">{acad_panes}</div>
    </div>
  </div>
</section>
'''

# ================================================================ experience
exp = [
    ('ledger', 'One-month internship · Casablanca', 'Stage d’un mois · Casablanca', 'Odico Conseil, accounting firm', 'Odico Conseil, cabinet comptable',
     'During a one-month introductory internship, I gained exposure to SME bookkeeping, VAT procedures, balance sheets and income statements, using Excel, Sage Compta and Sage Paie.', 'Lors d’un stage d’initiation d’un mois, j’ai découvert la comptabilité des PME, les procédures de TVA, les bilans et CPC, avec Excel, Sage Compta et Sage Paie.'),
    ('people', 'Qingdao · 2024–2025', 'Qingdao · 2024–2025', 'Support for newly arrived students', 'Accueil d’étudiants marocains',
     'Helped more than 20 newly admitted Moroccan students settle into university life in China, academically and culturally.', 'Accompagnement de plus de 20 étudiants marocains nouvellement admis dans leur arrivée à l’université en Chine, sur le plan académique et culturel.'),
    ('store', 'Part-time', 'Temps partiel', 'AFRA Hardware Store', 'Quincaillerie AFRA',
     'Sales, customers and day-to-day operations in the family hardware store.', 'Vente, relation client et opérations courantes dans la quincaillerie familiale.'),
    ('web', 'Since 2022', 'Depuis 2022', 'Online stores and domain names', 'Boutiques en ligne et noms de domaine',
     'Freelance online-store building and management, and listing brandable domain names on Afternic, Atom and Spaceship.', 'Création et gestion de boutiques en ligne en freelance, et mise en vente de noms de domaine sur Afternic, Atom et Spaceship.'),
    ('candles', 'Independent', 'En indépendant', 'Futures trading', 'Trading de contrats à terme',
     'Independent futures trading experience: passed Topstep and Alpha Futures evaluations and received Topstep payouts. This experience introduced me to disciplined decision-making and risk management.', 'Expérience indépendante en trading de contrats à terme : évaluations Topstep et Alpha Futures réussies et paiements Topstep reçus. Cette expérience m’a sensibilisé à la discipline et à la gestion du risque.'),
]
ICONS = {
    'ledger': '<rect x="14" y="8" width="36" height="48" rx="4"/><path d="M22 20h20M22 28h20M22 36h12"/><path d="M38 46l4 4 8-10"/>',
    'people': '<circle cx="24" cy="22" r="7"/><circle cx="42" cy="24" r="6"/><path d="M10 50c2-9 8-13 14-13s12 4 14 13"/><path d="M36 38c6 0 11 4 13 12"/>',
    'store': '<path d="M10 24l4-12h36l4 12"/><path d="M10 24c0 5 4 7 8 7s8-2 8-7c0 5 4 7 6 7s6-2 6-7c0 5 4 7 8 7s8-2 8-7"/><path d="M14 31v21h36V31"/><path d="M27 52V40h10v12"/>',
    'web': '<rect x="8" y="12" width="48" height="36" rx="4"/><path d="M8 21h48"/><circle cx="14" cy="16.5" r="1"/><path d="M18 31h14M18 38h24"/><path d="M44 30l4 4-4 4"/>',
    'candles': '<path d="M14 10v44M30 14v40M46 8v44"/><rect x="10" y="20" width="8" height="20" rx="1.5"/><rect x="26" y="26" width="8" height="14" rx="1.5"/><rect x="42" y="16" width="8" height="22" rx="1.5"/>',
}
exp_html = ''.join(f'''<li class="xc" data-i="{k}">
      <div class="xc__top"><span class="xc__n">0{k + 1}</span><svg class="xc__ic" viewBox="0 0 64 64" aria-hidden="true">{ICONS[ic]}</svg></div>
      {t('p', w1, w2, 'kicker')}{t('h3', t1, t2, 'h4')}{t('p', b1, b2, 'xc__b')}
    </li>''' for k, (ic, w1, w2, t1, t2, b1, b2) in enumerate(exp))

experience = f'''
<section class="section xsec" id="experience" aria-labelledby="experience-title">
  <div class="wrap">
      {shead('III.', 'experience', 'Work experience', 'Expériences', 'Practical exposure to accounting, customer service, digital commerce and financial markets, alongside my studies.', 'Des expériences pratiques en comptabilité, relation client, commerce numérique et marchés financiers, en parallèle de mes études.')}
      <ol class="xgrid" id="xgrid">{exp_html}</ol>
  </div>
</section>
'''

# ================================================================ education
schools = [
    ('2024', '2024', 'Oum Elbanine High School, Casablanca', 'Lycée Oum Elbanine, Casablanca', 'Scientific baccalaureate in Physics and Chemistry.', 'Baccalauréat scientifique, Sciences Physiques et Chimiques.'),
    ('2024–2025', '2024–2025', 'China University of Petroleum (East China)', 'China University of Petroleum (East China)', 'Software engineering in Qingdao, Shandong.', 'Génie logiciel à Qingdao, Shandong.'),
    ('2025 to now', 'Depuis 2025', 'EST Casablanca, Hassan II University', 'EST Casablanca, Université Hassan II', 'DUT in Banking, Finance and Insurance, second year.', 'DUT Banque, Finance et Assurance, deuxième année.'),
]
school_html = ''.join(f'''<li class="school{" school--now" if k == 2 else ""}"><span class="school__dot" aria-hidden="true"></span>{t('p', w1, w2, 'kicker')}{t('h3', t1, t2, 'h5')}{t('p', b1, b2)}</li>''' for k, (w1, w2, t1, t2, b1, b2) in enumerate(schools))

dut = [('General, advanced and management accounting', 'Comptabilité générale, approfondie et de gestion'), ('Corporate tax', 'Fiscalité des entreprises'),
       ('Financial analysis', 'Analyse financière'), ('Financial markets', 'Marchés financiers'), ('Banking and insurance', 'Banque et assurance'),
       ('Economics and statistics', 'Économie et statistiques'), ('Management and entrepreneurship', 'Management et entrepreneuriat'),
       ('Information systems and ERP', 'Systèmes d’information et ERP'), ('Computer science and AI', 'Informatique et IA'), ('Business English', 'Business English')]
dut_html = ''.join(f'<li><span class="sheet__n">{k + 1:02d}</span>{s(en, fr)}</li>' for k, (en, fr) in enumerate(dut))
interests = [('Teaching', 'Enseignement'), ('Entrepreneurship', 'Entrepreneuriat'), ('Technology and AI', 'Technologie et IA'), ('Finance and trading', 'Finance et trading'),
             ('E-commerce', 'E-commerce'), ('Data analytics', 'Analyse de données'), ('Languages and cultures', 'Langues et cultures du monde')]
int_html = ''.join(f'<li><span class="sheet__n">{k + 1:02d}</span>{s(en, fr)}</li>' for k, (en, fr) in enumerate(interests))


def chips(items):
    return '<div class="chips">' + ''.join(x if x.startswith('<') else '<span>%s</span>' % x for x in items) + '</div>'


tools_html = f'''{t('p', 'Accounting', 'Comptabilité', 'kicker')}{chips(['Microsoft Excel', 'Sage Compta', 'Sage Paie'])}{t('p', 'Web and digital', 'Web et numérique', 'kicker')}{chips(['GitHub', 'Cloudflare Pages', 'Vimeo', s('Website building', 'Création de sites'), s('Domain management', 'Gestion de domaines'), s('AI-assisted development', 'Développement assisté par IA'), s('E-commerce', 'E-commerce')])}'''
learn_html = chips(['Python', 'SQL', 'R', 'Power BI', 'Tableau', s('Business intelligence', 'Business intelligence'), s('Data analytics', 'Analyse de données')]) + t('p', 'Alongside the Google Data Analytics certificate, in progress.', 'En parallèle du certificat Google Data Analytics, en cours.', 'skills__note')
lang_rows = [('Arabic', 'Arabe', 'Native', 'Langue maternelle', 5), ('Tamazight', 'Tamazight', 'Fluent', 'Courant', 4), ('French', 'Français', 'Advanced', 'Avancé', 4),
             ('English', 'Anglais', 'Advanced · Duolingo 125', 'Avancé · Duolingo 125', 4), ('Mandarin', 'Mandarin', 'About HSK 2, self-assessed', 'Environ HSK 2, auto-évalué', 2)]
lang_html = ''.join(f'<li><span class="lg__name">{s(a, b)}</span><span class="lg__dots" style="--v:{v}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="lg__lvl">{s(c, d)}</span></li>' for a, b, c, d, v in lang_rows)
skill_tabs = [('tools', 'Tools I have used', 'Outils déjà utilisés', tools_html), ('learn', 'Learning now', 'En cours d’apprentissage', learn_html), ('lang', 'Languages', 'Langues', f'<ul class="lg">{lang_html}</ul>')]
sk_tabs = ''.join(f'<button type="button" role="tab" class="skills__tab{" is-on" if k == 0 else ""}" id="skt-{i}" aria-controls="skp-{i}" aria-selected="{"true" if k == 0 else "false"}">{s(en, fr)}</button>' for k, (i, en, fr, _) in enumerate(skill_tabs))
sk_panes = ''.join(f'<div class="skills__pane" role="tabpanel" id="skp-{i}" aria-labelledby="skt-{i}"{"" if k == 0 else " hidden"}>{body}</div>' for k, (i, en, fr, body) in enumerate(skill_tabs))

education = f'''
<section class="section" id="education" aria-labelledby="education-title">
  <div class="wrap">
    {shead('IV.', 'education', 'Education and skills', 'Formation et compétences')}
    <ol class="schools" id="schools"><span class="schools__line" aria-hidden="true"><span id="schools-line"></span></span>{school_html}</ol>
    <div class="edu2">
      <div class="skills" data-reveal>
        <div class="skills__tabs" role="tablist" {attr('aria-label', 'Skills', 'Compétences')}><span class="skills__pill" id="sk-pill" aria-hidden="true"></span>{sk_tabs}</div>
        <div class="skills__body">{sk_panes}</div>
      </div>
      <div class="opens">
        <button type="button" class="open" data-sheet="sheet-dut" data-reveal>
          <span class="open__n">10</span>
          <span class="open__txt">{t('span', 'What the DUT covers', 'Ce que couvre le DUT', 'open__t')}{t('span', 'Accounting, tax, markets, banking and more', 'Comptabilité, fiscalité, marchés, banque et plus', 'open__d')}</span>
          <span class="open__ic">{PLUS}</span>
        </button>
        <button type="button" class="open" data-sheet="sheet-int" data-reveal>
          <span class="open__n">07</span>
          <span class="open__txt">{t('span', 'Interests', 'Centres d’intérêt', 'open__t')}{t('span', 'Teaching, technology, finance and more', 'Enseignement, technologie, finance et plus', 'open__d')}</span>
          <span class="open__ic">{PLUS}</span>
        </button>
      </div>
    </div>
  </div>
</section>
'''

# ================================================================ credentials
credentials = f'''
<section class="section" id="credentials" aria-labelledby="credentials-title">
  <div class="wrap">
    {shead('V.', 'credentials', 'Credentials and achievements', 'Certifications et réalisations')}
    <div class="creds">
      <article class="cred cred--tefl" data-reveal data-tilt>
        {t('p', 'Certificate · 120 hours', 'Certification · 120 heures', 'kicker')}
        <p class="cred__big"><span data-count="120">120</span><small>h</small></p>
        <h3 class="h4">TEFL</h3>
        {t('p', 'Teaching English as a Foreign Language, Bridge Education Group, with Teaching Business English, Teaching English to Young Learners and Grammar Advisor.', 'Teaching English as a Foreign Language, Bridge Education Group, avec Teaching Business English, Teaching English to Young Learners et Grammar Advisor.')}
      </article>
      <article class="cred cred--det" data-reveal data-tilt>
        {t('p', 'Language test · 2026', 'Test de langue · 2026', 'kicker')}
        <div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="ring__v" id="ring-v" cx="60" cy="60" r="52"/></svg><p><span data-count="125">125</span><small>/160</small></p></div>
        <h3 class="h4">Duolingo English Test</h3>
        {t('p', '125 out of 160, official score.', '125 sur 160, score officiel.')}
      </article>
      <article class="cred" data-reveal data-tilt>{t('p', 'Trading evaluation', 'Évaluation de trading', 'kicker')}<h3 class="h4">Topstep</h3>{t('p', 'Passed the evaluation and received trading payouts.', 'Évaluation réussie et paiements de trading reçus.')}<span class="cred__mark" aria-hidden="true">✓</span></article>
      <article class="cred" data-reveal data-tilt>{t('p', 'Trading evaluation', 'Évaluation de trading', 'kicker')}<h3 class="h4">Alpha Futures</h3>{t('p', 'Passed the trading evaluation.', 'Évaluation de trading réussie.')}<span class="cred__mark" aria-hidden="true">✓</span></article>
      <article class="cred cred--prog" data-reveal data-tilt><p class="kicker"><span class="live" aria-hidden="true"></span>{s('In progress', 'En cours')}</p><h3 class="h4">Google Data Analytics</h3>{t('p', 'Professional certificate in data analytics.', 'Certificat professionnel en analyse de données.')}<span class="cred__stripe" aria-hidden="true"></span></article>
    </div>
  </div>
</section>
'''

# ================================================================ contact
goals = [('Continue in accounting, finance and audit after the DUT', 'Poursuivre en comptabilité, finance et audit après le DUT'),
         ('Stronger data analytics and programming skills', 'Progresser en analyse de données et en programmation'),
         ('Financial data, risk or credit analysis', 'Analyse de données financières, du risque ou du crédit'),
         ('More useful digital and education tools', 'De nouveaux outils numériques et éducatifs utiles')]
goals_html = ''.join(f'<li class="goal"><span class="goal__n">0{k + 1}</span>{s(en, fr)}</li>' for k, (en, fr) in enumerate(goals))
crows = [('Email', 'E-mail', 'Hamza@ghouzlani.com', EMAIL, False), ('LinkedIn', 'LinkedIn', 'Hamza Ghouzlani', 'https://www.linkedin.com/in/hamza-ghouzlani-2449203a3/', True),
         ('Phone', 'Téléphone', '+212 644 351 240', 'tel:+212644351240', False)]
crows_html = ''.join(f'''<li><a href="{href}"{' target="_blank" rel="noopener"' if ext else ''}>{t('span', a, b, 'crow__k')}<span class="crow__v">{v}</span>{EXT if ext else ARROW}</a></li>''' for a, b, v, href, ext in crows)

contact = f'''
<section class="contact" id="contact" aria-labelledby="contact-title">
  <div class="contact__glow" aria-hidden="true"></div>
  <div class="wrap contact__in">
    <div class="contact__main">
      <p class="kicker"><span aria-hidden="true">VI. </span>{s('Contact', 'Contact')}</p>
      {t('h2', 'Let’s connect', 'Échangeons', 'contact__title', 'id="contact-title" data-split')}
      {t('p', 'I am looking for a two-month final-year internship in Casablanca starting in April 2027, ideally in financial data analysis, risk or credit analysis. I also welcome conversations about finance, technology and education.', 'Je recherche un stage de fin d’études de deux mois à Casablanca à partir d’avril 2027, idéalement en analyse de données financières, risque ou crédit. Je suis aussi ouvert aux échanges sur la finance, la technologie et l’éducation.', 'lead', 'data-reveal')}
      <div class="hero__actions" data-reveal>
        <a class="btn btn--light" href="{EMAIL}" data-magnetic>{s('Email Hamza', 'Écrire à Hamza')}{ARROW}</a>
        <button type="button" class="btn btn--ghost" id="copy-btn" data-copy="Hamza@ghouzlani.com">{s('Copy email address', 'Copier l’adresse e-mail')}</button>
      </div>
    </div>
    <div class="contact__side">
      <ul class="crows">{crows_html}</ul>
      <div class="goals">{t('h3', 'What I’m working towards', 'Mes objectifs', 'h5')}<ul class="goals__grid">{goals_html}</ul></div>
    </div>
  </div>
</section>
'''

footer = f'''
<footer class="ftr">
  <div class="wrap">
    <p class="ftr__word" id="ftr-word" aria-hidden="true">Ghouzlani</p>
    <div class="ftr__row">
      <p>© <span id="year">2026</span> Hamza Ghouzlani · {s('Casablanca, Morocco', 'Casablanca, Maroc')}</p>
      <p class="ftr__credits">{s('Photographs via Wikimedia Commons, CC BY-SA 4.0:', 'Photographies via Wikimedia Commons, CC BY-SA 4.0 :')}
        <a href="https://commons.wikimedia.org/wiki/File:Casablanca_morocco.jpg" target="_blank" rel="noopener">elmadani</a>,
        <a href="https://commons.wikimedia.org/wiki/File:%E9%9D%92%E5%B2%9B%E6%B5%AE%E5%B1%B1%E6%B9%BE%E6%97%A5%E6%99%AF%E6%98%A5.jpg" target="_blank" rel="noopener">KangTyngrwey</a>,
        <a href="https://commons.wikimedia.org/wiki/File:Sunrise_in_Casablanca_with_Hassan_II_Mosque.jpg" target="_blank" rel="noopener">SpreeTom</a></p>
      <a class="link" href="#top">{s('Back to top', 'Retour en haut')} ↑</a>
    </div>
  </div>
</footer>
'''

overlays = f'''
<dialog class="viewer" id="viewer" aria-label="Rosewood Hotel presentation">
  <div class="viewer__top"><p class="viewer__t" id="viewer-title"></p><p class="viewer__c"><span id="viewer-i">1</span> / <span id="viewer-n">11</span></p><button type="button" class="tool" id="viewer-close" {attr('aria-label', 'Close presentation', 'Fermer la présentation')}>✕</button></div>
  <div class="viewer__stage"><button type="button" class="viewer__nav" id="viewer-prev" {attr('aria-label', 'Previous slide', 'Diapositive précédente')}>←</button><img id="viewer-img" alt=""><button type="button" class="viewer__nav" id="viewer-next" {attr('aria-label', 'Next slide', 'Diapositive suivante')}>→</button></div>
  <div class="viewer__thumbs" id="viewer-thumbs"></div>
</dialog>
<dialog class="sheet" id="sheet-dut" aria-labelledby="sheet-dut-t">
  <div class="sheet__head"><div>{t('p', 'DUT Banking, Finance and Insurance', 'DUT Banque, Finance et Assurance', 'kicker')}{t('h3', 'What the DUT covers', 'Ce que couvre le DUT', 'h4', 'id="sheet-dut-t"')}</div><button type="button" class="tool" data-close {attr('aria-label', 'Close', 'Fermer')}>✕</button></div>
  <ol class="sheet__list">{dut_html}</ol>
</dialog>
<dialog class="sheet" id="sheet-int" aria-labelledby="sheet-int-t">
  <div class="sheet__head"><div>{t('p', 'Beyond the classroom', 'Au-delà des cours', 'kicker')}{t('h3', 'Interests', 'Centres d’intérêt', 'h4', 'id="sheet-int-t"')}</div><button type="button" class="tool" data-close {attr('aria-label', 'Close', 'Fermer')}>✕</button></div>
  <ol class="sheet__list">{int_html}</ol>
</dialog>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
'''

icons = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-ext" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>
  <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
  <symbol id="i-sun" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></symbol>
</svg>'''

TITLE_EN = 'Hamza Ghouzlani · Finance student & hybrid entrepreneur'
TITLE_FR = 'Hamza Ghouzlani · Étudiant en finance et entrepreneur hybride'
DESC_EN = 'Finance student at EST Casablanca and founder of BillQuiry. Projects, experience, education and contact.'
DESC_FR = 'Étudiant en finance à l’EST Casablanca et fondateur de BillQuiry. Projets, expériences, formation et contact.'

page = f'''<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{TITLE_EN}</title>
<meta name="description" content="{DESC_EN}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#F3EDE2">
<meta property="og:title" content="{TITLE_EN}">
<meta property="og:description" content="{DESC_EN}">
<meta property="og:type" content="website">
<meta property="og:image" content="assets/img/casablanca-rooftops.webp">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2212%22%20fill%3D%22%231c1a17%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23ede7da%22%20stroke-width%3D%223.5%22%20stroke-linecap%3D%22square%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M13%2019v26M28%2019v26M13%2032h15M10%2019h6m9%200h6M10%2045h6m9%200h6%22%2F%3E%3Cpath%20d%3D%22M53%2023c-3-4-7-5-10-4-7%201-11%206-11%2013%200%208%205%2013%2012%2013%204%200%207-1%2010-3V32H44%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E">
<link rel="preload" href="assets/fonts/cormorant-garamond-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/hanken-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/site.css">
<link rel="stylesheet" href="assets/paper.css">
<link rel="stylesheet" href="assets/fold.css">
<script>
(function(){{var d=document.documentElement;try{{var t=localStorage.getItem('hg-theme');if(t)d.dataset.theme=t;var l=new URLSearchParams(location.search).get('lang')||localStorage.getItem('hg-lang');if(l==='fr')d.lang='fr';}}catch(e){{}}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){{d.classList.add('anim');d.classList.add('fold-intro');setTimeout(function(){{if(!window.__hg)d.classList.remove('anim')}},3000);}}}})();
</script>
</head>
<body>
<div class="fold" id="fold-intro" aria-hidden="true"><div class="fold__desk"></div><div class="fold__letter"><div class="fold__shadow"></div><div class="fold__p fold__p--top"><div class="fold__face fold__front"><i class="fold__shade"></i></div><div class="fold__face fold__back"><i class="fold__shade"></i><span class="fold__seal">HG</span></div></div><div class="fold__p fold__p--mid"><div class="fold__face fold__front"><i class="fold__shade"></i><i class="fold__crease fold__crease--a"></i><i class="fold__crease fold__crease--b"></i></div></div><div class="fold__p fold__p--bot"><div class="fold__face fold__front"><i class="fold__shade"></i></div><div class="fold__face fold__back"><i class="fold__shade"></i></div></div></div></div>
{icons}
{header}
<main id="main">
{hero}
{path}
{projects}
{experience}
{education}
{credentials}
{contact}
</main>
{footer}
{overlays}
<script src="assets/vendor/gsap.min.js" defer></script>
<script src="assets/vendor/ScrollTrigger.min.js" defer></script>
<script src="assets/vendor/SplitText.min.js" defer></script>
<script src="assets/vendor/DrawSVGPlugin.min.js" defer></script>
<script src="assets/vendor/lenis.min.js" defer></script>
<script src="assets/i18n.js" defer></script>
<script src="assets/fold.js" defer></script>
<script src="assets/site.js" defer></script>
</body>
</html>
'''

FR['__title'] = TITLE_FR
FR['__desc'] = DESC_FR
FR['__theme_dark'] = ['Switch to dark mode', 'Passer en mode sombre']
FR['__theme_light'] = ['Switch to light mode', 'Passer en mode clair']
FR['__copied'] = ['Email address copied', 'Adresse e-mail copiée']
FR['__menu_open'] = ['Open menu', 'Ouvrir le menu']
FR['__menu_close'] = ['Close menu', 'Fermer le menu']

open(os.path.join(ROOT, 'index.html'), 'w').write(page)
open(os.path.join(ROOT, 'assets', 'i18n.js'), 'w').write('/* French text, generated by tools/build.py */\nwindow.HG_FR = ' + json.dumps(FR, ensure_ascii=False, indent=0) + ';\n')
print('built', len(page), 'bytes,', len(FR), 'strings')
