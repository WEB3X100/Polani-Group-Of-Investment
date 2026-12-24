import { projects } from './polani-map/projects.mjs';

export const aboutPath = '/en/about-the-investor';
export const aboutDescription = 'Get to know Farhad’s real estate work and the Polani Group of Investments portfolio across Dallas–Fort Worth and North Texas.';
export const aboutIntro = 'Polani Group of Investments brings together Farhad’s work in real estate investment and development. Our flagship development is the McLendon-Chisholm Retail Center at SH 205 and FM 550. Our portfolio spans neighborhood retail, residential properties, and land across Dallas–Fort Worth and nearby North Texas communities.';
export const aboutPortfolio = 'Our Developments portfolio includes ' + new Intl.ListFormat('en-US').format(projects.map(({ name }) => name)) + '.';
