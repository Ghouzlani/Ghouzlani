#!/usr/bin/env python3
"""Builds index.html and assets/i18n.js from one place.

Every visible string is written once here, in English and French.
Run:  python3 tools/build.py
"""
import json, os, hashlib, html as H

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
    k = key()
    FR[k] = fr
    return '%s="%s" data-i18n-%s="%s"' % (name, H.escape(en), name, k)


EMAIL = 'mailto:Hamza@ghouzlani.com'
WHATSAPP = '212644351240'
EXT = ' target="_blank" rel="noopener"'


def work(id_, url):
    """Marks a block as a project: clicking it opens the popup, hovering shows the preview."""
    return f'data-work="{id_}" data-url="{url}"'


def see(en='See the work', fr='Voir le projet'):
    return f'<button type="button" class="lnk" aria-haspopup="dialog">{s(en, fr)}</button>'


def section(id_, num, en, fr, body):
    return f'''
<section class="sec" id="{id_}" aria-labelledby="{id_}-t">
  <div class="wrap">
    <header class="sec__head"><span class="sec__num" aria-hidden="true">{num}</span>{t('h2', en, fr, 'sec__t', 'id="%s-t"' % id_)}</header>
    {body}
  </div>
</section>'''


# ================================================================ masthead
nav = [('path', 'Path', 'Parcours'), ('projects', 'Projects', 'Projets'), ('experience', 'Experience', 'Expérience'),
       ('education', 'Education', 'Formation'), ('credentials', 'Credentials', 'Certifications'), ('contact', 'Contact', 'Contact')]
nav_html = ''.join('<a href="#%s">%s</a>' % (i, s(en, fr)) for i, en, fr in nav)

masthead = f'''
<a class="skip" href="#main">{s('Skip to content', 'Aller au contenu')}</a>
<div class="bar" id="bar" aria-hidden="true"><div class="wrap bar__in"><a href="#top" tabindex="-1">Hamza Ghouzlani</a><a href="{EMAIL}" tabindex="-1">{s('Email', 'E-mail')}</a></div></div>
<header class="mast" id="top">
  <div class="wrap">
    <div class="mast__top">
      <span>{s('Casablanca, Morocco', 'Casablanca, Maroc')}</span>
      <span class="mast__date" id="date"></span>
      <button type="button" class="lang" id="lang-btn" {attr('aria-label', 'Lire en français', 'Read in English')}>{s('Français', 'English')}</button>
    </div>
    <div class="rule rule--double" aria-hidden="true"></div>
    <h1 class="mast__name"><span class="mast__first">Hamza</span> <span class="mast__last">Ghouzlani</span></h1>
    <div class="rule" aria-hidden="true"></div>
    {t('p', 'Finance student <i>&amp;</i> founder of BillQuiry', 'Étudiant en finance <i>&amp;</i> fondateur de BillQuiry', 'mast__what')}
    <div class="rule rule--double" aria-hidden="true"></div>
    <nav class="mast__nav" {attr('aria-label', 'Sections', 'Rubriques')}>{nav_html}</nav>
  </div>
</header>
'''

# ================================================================ path
chapters = [
    ('2024 · Casablanca', '2024 · Casablanca', 'Scientific baccalaureate', 'Baccalauréat scientifique',
     'Physics and Chemistry, Oum Elbanine High School.', 'Sciences physiques et chimiques, lycée Oum Elbanine.',
     'casablanca-rooftops', 853, 'Rooftops of central Casablanca', 'Les toits du centre de Casablanca'),
    ('2024–2025 · Qingdao', '2024–2025 · Qingdao', 'Software engineering', 'Génie logiciel',
     'China University of Petroleum. Helped 20+ Moroccan students settle in.', 'China University of Petroleum. Accueil de plus de 20 étudiants marocains.',
     'qingdao', 720, 'The Qingdao waterfront at Fushan Bay', 'Le front de mer de Qingdao, baie de Fushan'),
    ('Since 2025 · Casablanca', 'Depuis 2025 · Casablanca', 'Banking, finance & insurance', 'Banque, finance et assurance',
     'DUT, second year, EST Casablanca, Hassan II University.', 'DUT, deuxième année, EST Casablanca, Université Hassan II.',
     'casablanca-sunrise', 720, 'Casablanca at sunrise, with the Hassan II Mosque', 'Casablanca au lever du soleil, avec la mosquée Hassan II'),
]
path_html = '<div class="path">' + ''.join(f'''<figure class="story">
      <img src="assets/img/{img}.webp" width="1280" height="{h}" loading="lazy" decoding="async" {attr('alt', a1, a2)}>
      <figcaption>{t('p', w1, w2, 'kicker')}{t('h3', t1, t2, 'h3')}{t('p', b1, b2)}</figcaption>
    </figure>''' for w1, w2, t1, t2, b1, b2, img, h, a1, a2 in chapters) + '</div>'

# ================================================================ projects
acad = [
    ('Grossiste Al Baraka', 'Grossiste Al Baraka', 'AI course · in progress', 'Cours d’IA · en cours',
     'Prototype to run a fictional wholesaler: orders, VAT, invoicing, payments and a sales dashboard.',
     'Prototype de gestion d’un grossiste fictif : commandes, TVA, facturation, paiements et tableau de bord.',
     see(), work('albaraka', 'https://studybfa.org/test/demo.html')),
    ('Sports club management', 'Management des clubs sportifs', 'Final-year project · in progress', 'Projet de fin d’études · en cours',
     'Legal, accounting and tax frameworks of Moroccan clubs, compared with France, England and Spain.',
     'Cadres juridique, comptable et fiscal des clubs marocains, comparés à la France, l’Angleterre et l’Espagne.', '', ''),
    ('Rosewood Hotel crisis simulation', 'Simulation de crise Rosewood Hotel', 'Second year · in English', 'Deuxième année · en anglais',
     'Running a hotel through an Ebola outbreak during AFCON, across five departments.',
     'Gérer un hôtel pendant la CAN face à une épidémie d’Ebola, avec cinq directions.',
     see('View slides', 'Voir les slides'), 'data-work="rosewood"'),
    ('Business management simulation', 'Simulation de gestion d’entreprise', 'First year', 'Première année',
     'Running a fictional company over five periods, from product to performance review.',
     'Diriger une entreprise fictive sur cinq périodes, du produit à l’évaluation des résultats.', '', ''),
]
acad_html = ''.join(f'''<li class="row" {data}>{t('p', w1, w2, 'row__k')}<div>{t('h4', t1, t2, 'h4')}{t('p', b1, b2)}</div><div class="row__act">{act}</div></li>''' for t1, t2, w1, w2, b1, b2, act, data in acad)

projects_body = f'''
    <article class="lead-story" {work('billquiry', 'https://billquiry.com')}>
      {t('p', 'Founder · main company', 'Fondateur · entreprise principale', 'kicker')}
      <h3 class="lead-story__t">BillQuiry <i>LLC</i></h3>
      {t('p', 'A digital studio that designs and builds landing pages, learning platforms, portfolios and web apps.', 'Un studio numérique qui conçoit des landing pages, plateformes d’apprentissage, portfolios et applications web.', 'lead-story__d')}
      {see()}
    </article>
    <div class="cols">
      <article class="col" {work('studybfa', 'https://studybfa.org')}>
        {t('p', 'Founder & developer', 'Fondateur et développeur', 'kicker')}
        <h3 class="h3">Study BFA</h3>
        {t('p', 'Finance courses made easy to revise: notes, quizzes, flashcards, mind maps and videos.', 'Des cours de finance faciles à réviser : fiches, quiz, flashcards, cartes mentales et vidéos.')}
        {see()}
      </article>
      <article class="col" {work('theteacher', 'https://theteacher.ma')}>
        {t('p', 'Founder & teacher', 'Fondateur et professeur', 'kicker')}
        <h3 class="h3">The Teacher</h3>
        {t('p', 'Private English lessons, online and at home in Casablanca.', 'Cours particuliers d’anglais, en ligne et à domicile à Casablanca.')}
        {see()}
      </article>
    </div>
    {t('h3', 'Academic projects', 'Projets académiques', 'sub')}
    <ul class="rows">{acad_html}</ul>
'''

# ================================================================ experience
exp = [
    ('Internship · 1 month', 'Stage · 1 mois', 'Odico Conseil, accounting firm', 'Odico Conseil, cabinet comptable',
     'SME bookkeeping, VAT, balance sheets, with Excel, Sage Compta and Sage Paie.', 'Comptabilité de PME, TVA, bilans, avec Excel, Sage Compta et Sage Paie.'),
    ('Qingdao · 2024–2025', 'Qingdao · 2024–2025', 'Student support', 'Accueil d’étudiants',
     'Helped 20+ newly arrived Moroccan students settle into university in China.', 'Accompagnement de plus de 20 étudiants marocains à leur arrivée en Chine.'),
    ('Part-time', 'Temps partiel', 'AFRA Hardware Store', 'Quincaillerie AFRA',
     'Sales, customers and daily operations in the family store.', 'Vente, relation client et opérations dans le commerce familial.'),
    ('Since 2022', 'Depuis 2022', 'Online stores & domain names', 'Boutiques en ligne et noms de domaine',
     'Freelance e-commerce; domain names listed on Afternic, Atom and Spaceship.', 'E-commerce en freelance ; noms de domaine sur Afternic, Atom et Spaceship.'),
    ('Independent', 'Indépendant', 'Futures trading', 'Trading de contrats à terme',
     'Passed Topstep and Alpha Futures evaluations; received Topstep payouts.', 'Évaluations Topstep et Alpha Futures réussies ; paiements Topstep reçus.'),
]
exp_html = '<ul class="rows">' + ''.join(f'''<li class="row">{t('p', w1, w2, 'row__k')}<div>{t('h4', t1, t2, 'h4')}{t('p', b1, b2)}</div></li>''' for w1, w2, t1, t2, b1, b2 in exp) + '</ul>'

# ================================================================ education
schools = [
    ('Since 2025', 'Depuis 2025', 'EST Casablanca, Hassan II University', 'EST Casablanca, Université Hassan II', 'DUT Banking, Finance and Insurance · second year', 'DUT Banque, Finance et Assurance · deuxième année'),
    ('2024–2025', '2024–2025', 'China University of Petroleum (East China)', 'China University of Petroleum (East China)', 'Software engineering · Qingdao', 'Génie logiciel · Qingdao'),
    ('2024', '2024', 'Oum Elbanine High School, Casablanca', 'Lycée Oum Elbanine, Casablanca', 'Scientific baccalaureate, Physics and Chemistry', 'Baccalauréat scientifique, sciences physiques et chimiques'),
]
school_html = '<ul class="rows">' + ''.join(f'''<li class="row">{t('p', w1, w2, 'row__k')}<div>{t('h4', t1, t2, 'h4')}{t('p', b1, b2)}</div></li>''' for w1, w2, t1, t2, b1, b2 in schools) + '</ul>'

facts = [
    ('The DUT covers', 'Le DUT couvre',
     'Accounting, corporate tax, financial analysis, financial markets, banking and insurance, economics and statistics, management, ERP, computer science and AI, Business English.',
     'Comptabilité, fiscalité, analyse financière, marchés financiers, banque et assurance, économie et statistiques, management, ERP, informatique et IA, Business English.'),
    ('Tools', 'Outils', 'Excel, Sage Compta, Sage Paie, GitHub, Cloudflare Pages, Vimeo, AI-assisted development.', 'Excel, Sage Compta, Sage Paie, GitHub, Cloudflare Pages, Vimeo, développement assisté par IA.'),
    ('Learning now', 'En apprentissage', 'Python, SQL, R, Power BI, Tableau, data analytics.', 'Python, SQL, R, Power BI, Tableau, analyse de données.'),
    ('Languages', 'Langues', 'Arabic (native), Tamazight (fluent), French (advanced), English (advanced), Mandarin (about HSK 2).', 'Arabe (maternelle), tamazight (courant), français (avancé), anglais (avancé), mandarin (environ HSK 2).'),
    ('Interests', 'Centres d’intérêt', 'Teaching, entrepreneurship, technology and AI, finance, e-commerce, data, languages and cultures.', 'Enseignement, entrepreneuriat, technologie et IA, finance, e-commerce, données, langues et cultures.'),
]
facts_html = '<dl class="facts">' + ''.join(f'''<div>{t('dt', a, b)}{t('dd', c, d)}</div>''' for a, b, c, d in facts) + '</dl>'

# ================================================================ credentials
creds = [
    ('120<small>h</small>', 'TEFL', 'Bridge Education Group · Young Learners, Business English, Grammar', 'Bridge Education Group · jeunes apprenants, Business English, grammaire'),
    ('125<small>/160</small>', 'Duolingo English Test', 'Official score, 2026', 'Score officiel, 2026'),
    ('Passed', 'Topstep', 'Trading evaluation, with payouts', 'Évaluation de trading, avec paiements'),
    ('Passed', 'Alpha Futures', 'Trading evaluation', 'Évaluation de trading'),
    ('In progress', 'Google Data Analytics', 'Professional certificate', 'Certificat professionnel'),
]
FRBIG = {'Passed': 'Réussi', 'In progress': 'En cours'}
cred_html = '<ul class="creds">' + ''.join(
    f'''<li>{(t('p', big, FRBIG[big], 'cred__big cred__big--w') if big in FRBIG else '<p class="cred__big">%s</p>' % big)}<h4 class="h4">{name}</h4>{t('p', d1, d2)}</li>'''
    for big, name, d1, d2 in creds) + '</ul>'

# ================================================================ contact
contact = f'''
<section class="sec sec--contact" id="contact" aria-labelledby="contact-t">
  <div class="wrap">
    <header class="sec__head"><span class="sec__num" aria-hidden="true">VI</span>{t('h2', 'Contact', 'Contact', 'sec__t', 'id="contact-t"')}</header>
    <div class="contact">
      <div>
        {t('p', 'Write to me about finance, technology or education.', 'Écrivez-moi pour parler finance, technologie ou éducation.', 'contact__lead')}
      <ul class="clist">
        <li><a href="{EMAIL}">{s('Email', 'E-mail', 'clist__k')}<span>Hamza@ghouzlani.com</span></a><button type="button" class="lnk" id="copy-btn" data-copy="Hamza@ghouzlani.com">{s('Copy', 'Copier')}</button></li>
        <li><a href="https://www.linkedin.com/in/hamza-ghouzlani-2449203a3/"{EXT}><span class="clist__k">LinkedIn</span><span>Hamza Ghouzlani</span></a></li>
        <li><a href="tel:+212644351240">{s('Phone', 'Téléphone', 'clist__k')}<span>+212 644 351 240</span></a></li>
      </ul>
      </div>
      <form class="coupon" id="form" data-wa="{WHATSAPP}" novalidate>
        {t('p', 'Send a message', 'Envoyer un message', 'h3')}
        <div class="field">{t('label', 'Your name', 'Votre nom', '', 'for="f-name"')}<input id="f-name" name="name" autocomplete="name" required></div>
        <div class="field">{t('label', 'Your message', 'Votre message', '', 'for="f-msg"')}<textarea id="f-msg" name="message" rows="4" required></textarea></div>
        <p class="coupon__err" id="form-err" role="alert"></p>
        <div class="coupon__send"><button type="submit" class="btn" value="email">{s('Send by email', 'Envoyer par e-mail')}</button><button type="submit" class="btn" value="whatsapp">{s('Send on WhatsApp', 'Envoyer sur WhatsApp')}</button></div>
        {t('p', 'Opens your email app or WhatsApp with the message ready to send.', 'Ouvre votre messagerie ou WhatsApp avec le message prêt à envoyer.', 'coupon__note')}
      </form>
    </div>
  </div>
</section>'''

footer = f'''
<footer class="ftr"><div class="wrap">
  <div class="rule rule--double" aria-hidden="true"></div>
  <div class="ftr__row">
    <p>© <span id="year">2026</span> Hamza Ghouzlani · {s('Casablanca, Morocco', 'Casablanca, Maroc')}</p>
    <p class="ftr__credits">{s('Photographs: Wikimedia Commons, CC BY-SA 4.0 —', 'Photographies : Wikimedia Commons, CC BY-SA 4.0 —')}
      <a href="https://commons.wikimedia.org/wiki/File:Casablanca_morocco.jpg"{EXT}>elmadani</a>,
      <a href="https://commons.wikimedia.org/wiki/File:%E9%9D%92%E5%B2%9B%E6%B5%AE%E5%B1%B1%E6%B9%BE%E6%97%A5%E6%99%AF%E6%98%A5.jpg"{EXT}>KangTyngrwey</a>,
      <a href="https://commons.wikimedia.org/wiki/File:Sunrise_in_Casablanca_with_Hassan_II_Mosque.jpg"{EXT}>SpreeTom</a></p>
    <a class="lnk" href="#top">{s('Back to top', 'Retour en haut')}</a>
  </div>
</div></footer>'''

cross = '<button type="button" class="x" data-close %s><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg></button>' % attr('aria-label', 'Close', 'Fermer')
viewer = f'''
<svg class="defs" aria-hidden="true"><filter id="ink" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="7" result="n"/><feGaussianBlur in="SourceGraphic" stdDeviation="0" result="b" id="ink-b"/><feDisplacementMap in="b" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" id="ink-d"/><feComponentTransfer><feFuncA type="linear" slope="1" intercept="0" id="ink-a"/></feComponentTransfer></filter></svg>
<figure class="peek" id="peek" aria-hidden="true"><img id="peek-img" alt="" width="560" height="350"></figure>
<dialog class="sheet" id="sheet" aria-labelledby="sheet-t">
  <div class="sheet__top"><p class="sheet__t" id="sheet-t"></p><a class="lnk" id="sheet-url" href="#"{EXT}>{s('Open the live site', 'Ouvrir le site')}</a>{cross}</div>
  <div class="sheet__body" id="sheet-body" tabindex="0"><img id="sheet-img" alt=""></div>
</dialog>
<dialog class="viewer" id="viewer" {attr('aria-label', 'Rosewood Hotel presentation', 'Présentation Rosewood Hotel')}>
  <div class="viewer__top"><p><span id="viewer-i">1</span> / <span id="viewer-n">11</span></p>{cross}</div>
  <div class="viewer__stage"><img id="viewer-img" alt=""></div>
  <div class="viewer__nav"><button type="button" class="lnk" id="viewer-prev">{s('Previous', 'Précédente')}</button><button type="button" class="lnk" id="viewer-next">{s('Next', 'Suivante')}</button></div>
</dialog>
<div class="toast" id="toast" role="status" aria-live="polite"></div>'''

main = (section('path', 'I', 'The path', 'Le parcours', path_html)
        + section('projects', 'II', 'Projects', 'Projets', projects_body)
        + section('experience', 'III', 'Experience', 'Expérience', exp_html)
        + section('education', 'IV', 'Education & skills', 'Formation et compétences', school_html + facts_html)
        + section('credentials', 'V', 'Credentials', 'Certifications', cred_html)
        + contact)


def v(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        return '%s?v=%s' % (path, hashlib.sha1(f.read()).hexdigest()[:10])


TITLE_EN = 'Hamza Ghouzlani · Finance student & founder of BillQuiry'
TITLE_FR = 'Hamza Ghouzlani · Étudiant en finance et fondateur de BillQuiry'
DESC_EN = 'Finance student at EST Casablanca and founder of BillQuiry. Projects, experience, education and contact.'
DESC_FR = 'Étudiant en finance à l’EST Casablanca et fondateur de BillQuiry. Projets, expériences, formation et contact.'
FR['__title'] = TITLE_FR
FR['__desc'] = DESC_FR
FR['__needs'] = ['Please add your name and a message.', 'Ajoutez votre nom et un message.']
FR['__subject'] = ['Message from ', 'Message de ']
FR['__copied'] = ['Email address copied', 'Adresse e-mail copiée']

WORK = {}
for f in sorted(os.listdir(os.path.join(ROOT, 'assets', 'work'))):
    WORK[f[:-5]] = v('assets/work/' + f)
I18N_JS = '/* French text, generated by tools/build.py */\nwindow.HG_FR = ' + json.dumps(FR, ensure_ascii=False, indent=0) + ';\nwindow.HG_WORK = ' + json.dumps(WORK, indent=0) + ';\n'
I18N_V = hashlib.sha1(I18N_JS.encode()).hexdigest()[:10]

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{TITLE_EN}</title>
<meta name="description" content="{DESC_EN}">
<meta name="theme-color" content="#EEEDE8">
<meta property="og:title" content="{TITLE_EN}">
<meta property="og:description" content="{DESC_EN}">
<meta property="og:type" content="website">
<meta property="og:image" content="assets/img/casablanca-rooftops.webp">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20fill%3D%22%23111%22%2F%3E%3Ctext%20x%3D%2232%22%20y%3D%2244%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2232%22%20text-anchor%3D%22middle%22%20fill%3D%22%23fff%22%3EHG%3C%2Ftext%3E%3C%2Fsvg%3E">
<link rel="preload" href="assets/fonts/newsreader-latin-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{v('assets/site.css')}">
<script>(function(d){{try{{var l=new URLSearchParams(location.search).get('lang')||localStorage.getItem('hg-lang');if(l==='fr')d.lang='fr'}}catch(e){{}}if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('anim')}})(document.documentElement)</script>
</head>
<body>
{masthead}
<main id="main">
{main}
</main>
{footer}
{viewer}
<script src="assets/i18n.js?v={I18N_V}" defer></script>
<script src="{v('assets/site.js')}" defer></script>
</body>
</html>
'''

open(os.path.join(ROOT, 'index.html'), 'w').write(page)
open(os.path.join(ROOT, 'assets', 'i18n.js'), 'w').write(I18N_JS)
print('built', len(page), 'bytes,', len(FR), 'strings')
