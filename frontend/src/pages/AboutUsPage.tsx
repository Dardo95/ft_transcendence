import { useLanguage } from '../locales/useLanguage';
import { Icons } from '../components/ui/icons';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { Bomb } from 'lucide-react';

import member1Avatar from '../assets/member1.jpg';
import member2Avatar from '../assets/member2.png';
import member3Avatar from '../assets/member3.jpg';
import member4Avatar from '../assets/member4.jpg';
import defaultAvatar from '../assets/default.jpg';

interface TeamMember {
  id: string;
  name: string;
  avatarUrl: string;
  accent: 'primary' | 'secondary';
  roleKey: string;
  defaultRole: string;
  contributionsKey: string;
  defaultContributions: string;
  githubUrl: string;
  githubName: string;
  linkedinUrl: string;
  linkedinName: string;
  school42Name: string;
  bombermanUrl: string;
  bombermanName: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'member-1',
    name: 'Oliver Zamora',
    avatarUrl: member1Avatar,
    accent: 'primary',
    roleKey: 'app.aboutUs.roles.frontendLead',
    defaultRole: 'Project Manager QA & Frontend Lead Developer',
    contributionsKey: 'app.aboutUs.contributions.member1',
    defaultContributions:
      'Frontend architecture & design system, orange/cyan theme tokens, routing, error recovery and responsive views; lobby redesign with configurable match settings, live host sync, quick invites & notification board; spectator UX, global toast notifications, accessibility, multi-language i18n engine (EN/ES/IT), social/chat, profile & project pages, session resilience, and project management & QA.',
    githubUrl: 'https://github.com/OliverKingz',
    githubName: 'OliverKingz',
    linkedinUrl: 'https://linkedin.com/in/oliver-king-zamora',
    linkedinName: 'Oliver King Zamora',
    school42Name: 'ozamora-',
    bombermanUrl: '/profile/ozamora-',
    bombermanName: 'ozamora-',
  },
  {
    id: 'member-2',
    name: 'Brenda Rivera',
    avatarUrl: member2Avatar,
    accent: 'primary',
    roleKey: 'app.aboutUs.roles.frontendArchitect',
    defaultRole: 'Product Owner & Frontend Architect/Designer',
    contributionsKey: 'app.aboutUs.contributions.member2',
    defaultContributions:
      'Product vision, branding & frontend architecture; original sprites and illustrations (Adobe Illustrator) with directional character animations, bombs, directional explosions, power-ups, wall borders, table decor and map previews; PixiJS game viewport with interpolated rendering, dynamic camera, in-match & fullscreen HUD, Rules page and its integrated interactive demo, i18n support, and visual art direction.',
    githubUrl: 'https://github.com/briveraarg',
    githubName: 'briveraarg',
    linkedinUrl: 'https://linkedin.com/in/brenrivera',
    linkedinName: 'Brenda Rivera',
    school42Name: 'brivera',
    bombermanUrl: '/profile/brivera',
    bombermanName: 'brivera',
  },
  {
    id: 'member-3',
    name: 'Raúl Pérez',
    avatarUrl: member3Avatar,
    accent: 'secondary',
    roleKey: 'app.aboutUs.roles.backendLead',
    defaultRole: 'Backend Lead Developer & Real-time/Game Engine',
    contributionsKey: 'app.aboutUs.contributions.member3',
    defaultContributions:
      'User authentication (JWT HttpOnly cookies & Google OAuth 2.0), WebSocket real-time gateways with payload validation, authoritative multiplayer game engine (movement correction, bomb chains, power-ups, spiral sudden-death overtime, abandon & disconnect grace), live matchmaking, synced lobby groups, active-match recovery, global chat, last-key keyboard input, and shared types & limits architecture.',
    githubUrl: 'https://github.com/RaulPerezDEV',
    githubName: 'RaulPerezDEV',
    linkedinUrl: 'https://linkedin.com/in/raúl-pérez-5b530114a',
    linkedinName: 'Raúl Pérez',
    school42Name: 'raperez-',
    bombermanUrl: '/profile/raperez-',
    bombermanName: 'raperez-',
  },
  {
    id: 'member-4',
    name: 'Eduardo Nogueira',
    avatarUrl: member4Avatar,
    accent: 'secondary',
    roleKey: 'app.aboutUs.roles.devopsLead',
    defaultRole: 'Technical Architect & DevOps Engineer',
    contributionsKey: 'app.aboutUs.contributions.member4',
    defaultContributions:
      'Docker Compose orchestration, Makefile automation & Nginx security hardening (HTTPS/WSS, upload limits & healthchecks); Prisma ORM & PostgreSQL schema, cleanup and seeding; backend domain architecture & unified HTTP/WS error handling, password & session security, live socket presence registry, users, friendship/blocking & avatar APIs, match history, kills & XP persistence, and WebSocket event docs.',
    githubUrl: 'https://github.com/Dardo95',
    githubName: 'Dardo95',
    linkedinUrl:
      'https://linkedin.com/in/eduardo-nogueira-santo-tomás-68b691144/',
    linkedinName: 'Eduardo Nogueira',
    school42Name: 'enogueir',
    bombermanUrl: '/profile/enogueir',
    bombermanName: 'enogueir',
  },
];

export function AboutUsPage() {
  const { t } = useLanguage();

  return (
    <div className={UI.shell.pageTight}>
      <div className={UI.shell.containerTight}>
        {/* Header Section */}
        <Card className={UI.card.headerCompact}>
          <div className={UI.badge.headerSecondary}>
            <span>{t('app.aboutUs.teamBadge') || '42 Madrid Team'}</span>
          </div>

          <h1 className="font-heading text-foreground mb-1 text-2xl font-extrabold md:text-3xl">
            {t('app.aboutUs.title') || 'About Us'}
          </h1>
          <p className={UI.text.pageSubtitle}>
            {t('app.aboutUs.subtitle') ||
              'Four 42 Madrid developers building a real-time multiplayer arcade experience driven by modern software architecture.'}
          </p>
        </Card>

        {/* Team Members Grid */}
        <section className={UI.shell.grid2Tight}>
          {TEAM_MEMBERS.map((member) => (
            <Card
              key={member.id}
              className={`${UI.card.sectionCompact} ${UI.row.interactive} flex flex-col justify-between`}
            >
              {/* Member Top Area: Avatar & Name */}
              <div className="flex items-start gap-3.5">
                {/* Circular Avatar */}
                <div
                  className={
                    member.accent === 'secondary'
                      ? UI.avatar.memberSecondary
                      : UI.avatar.memberPrimary
                  }
                >
                  <img
                    src={member.avatarUrl || defaultAvatar}
                    alt={member.name}
                    className={`${UI.avatar.full} rounded-full`}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-foreground truncate text-base font-bold sm:text-lg">
                    {member.name}
                  </h2>
                  <span
                    className={
                      member.accent === 'secondary'
                        ? UI.badge.roleSecondary
                        : UI.badge.rolePrimary
                    }
                  >
                    {t(member.roleKey) || member.defaultRole}
                  </span>
                </div>
              </div>

              {/* Contributions & Assigned Work */}
              <div className="my-2 flex-1">
                <h3 className={`mb-1 ${UI.text.sublabel}`}>
                  {t('app.aboutUs.contributionsLabel') ||
                    'Work & Contributions'}
                </h3>
                <p className={UI.text.body}>
                  {t(member.contributionsKey) || member.defaultContributions}
                </p>
              </div>

              {/* Social Links (GitHub, LinkedIn, School42, Bomberman Account) */}
              <div className={UI.list.socialGrid}>
                <a
                  href={member.githubUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={(
                    t('app.aboutUs.githubProfileAria') || '{name} on GitHub'
                  ).replace('{name}', member.name)}
                  className={UI.btn.social}
                >
                  <Icons.gitHub
                    className={`${UI.icon.sm} shrink-0 fill-current`}
                  />
                  <span className="truncate">{member.githubName}</span>
                </a>

                <a
                  href={member.linkedinUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={(
                    t('app.aboutUs.linkedinProfileAria') || '{name} on LinkedIn'
                  ).replace('{name}', member.name)}
                  className={UI.btn.social}
                >
                  <Icons.linkedIn
                    className={`${UI.icon.sm} shrink-0 fill-current`}
                  />
                  <span className="truncate">{member.linkedinName}</span>
                </a>

                <a
                  href={member.bombermanUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={(
                    t('app.aboutUs.bombermanAccountAria') ||
                    '{name} Bomberman account'
                  ).replace('{name}', member.name)}
                  className={UI.btn.social}
                >
                  <Bomb className={`${UI.icon.sm} shrink-0`} />
                  <span className="truncate">{member.bombermanName}</span>
                </a>

                <a
                  href={`https://profile.intra.42.fr/users/${member.school42Name}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={(
                    t('app.aboutUs.school42ProfileAria') ||
                    '{name} 42 School profile'
                  ).replace('{name}', member.name)}
                  className={UI.btn.social}
                >
                  <Icons.school42
                    className={`${UI.icon.sm} shrink-0 fill-current`}
                  />
                  <span className="truncate">{member.school42Name}</span>
                </a>
              </div>
            </Card>
          ))}
        </section>
      </div>
    </div>
  );
}
