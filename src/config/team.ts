/**
 * Membres de l'équipe affichés sur la page « L'agence ».
 * `photo` : chemin dans /public (facultatif). Dans `bio`, les passages entre **…** s'affichent en gras.
 */
export type TeamMember = { name: string; role: string; photo?: string; bio: string[]; motto?: string };

export const team: TeamMember[] = [
  {
    name: "Nanga Alexis Camara",
    role: "Co-fondateur & Responsable du développement de projets",
    photo: "/team/nanga-alexis-camara.jpg",
    bio: [
      "Diplômé en **Physique-Chimie** de l'**Institut Supérieur des Sciences de l'Éducation de Guinée**, je suis actuellement **Data Analyst**, un domaine qui me permet de développer mon **esprit analytique**, ma capacité de **réflexion stratégique** et ma maîtrise de la **prise de décision basée sur les données**.",
      "Animé par l'**entrepreneuriat**, l'**innovation** et l'**accompagnement des jeunes**, je participe à l'aventure Afrigate Travel en tant que **co-fondateur et leader de projet**.",
      "Ma vision est de contribuer à rendre les **opportunités d'études en Europe plus accessibles**, en accompagnant les étudiants dans la concrétisation de leurs **ambitions académiques et professionnelles**.",
      "À travers Afrigate Travel, je souhaite mettre mes compétences en **organisation**, en **analyse** et en **gestion de projets** au service d'une mission qui me tient à cœur :",
    ],
    motto: "transformer les ambitions en opportunités et les projets en réussites.",
  },
];
