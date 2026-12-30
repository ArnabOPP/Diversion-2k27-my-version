// Every photo, drawing and logo of the page in two sizes: a normal one, and one of 3840 px (4K) in public/4k. The browser
// takes the 4K file where the picture is shown large enough, on a screen sharp enough, to need it.
// file: [normal file, its width, 4K file, its width]
const IMAGES: Record<string, [string, number, string, number]> = {
  '/about/builders.webp': ['/about/builders.webp', 1440, '/4k/about/builders.webp', 3840],
  '/about/coordinators.webp': ['/4k/about/coordinators-1600.webp', 1600, '/4k/about/coordinators.webp', 3840],
  '/about/crew.webp': ['/about/crew.webp', 1440, '/4k/about/crew.webp', 3840],
  '/about/deep-work.webp': ['/about/deep-work.webp', 1440, '/4k/about/deep-work.webp', 3840],
  '/about/focus.webp': ['/about/focus.webp', 1440, '/4k/about/focus.webp', 3840],
  '/about/ideas.webp': ['/about/ideas.webp', 1440, '/4k/about/ideas.webp', 3840],
  '/about/lab.webp': ['/about/lab.webp', 1440, '/4k/about/lab.webp', 3840],
  '/about/laughs.webp': ['/about/laughs.webp', 1440, '/4k/about/laughs.webp', 3840],
  '/about/mentors.webp': ['/about/mentors.webp', 1440, '/4k/about/mentors.webp', 3840],
  '/about/prizes.webp': ['/about/prizes.webp', 1440, '/4k/about/prizes.webp', 3840],
  '/about/talk.webp': ['/about/talk.webp', 1440, '/4k/about/talk.webp', 3840],
  '/about/winners.webp': ['/about/winners.webp', 1440, '/4k/about/winners.webp', 3840],
  '/team/lead-organizer.webp': ['/4k/team/lead-organizer-1600.webp', 1391, '/4k/team/lead-organizer.webp', 3339],
  '/team/diptomoy.webp': ['/4k/team/diptomoy-1600.webp', 1600, '/4k/team/diptomoy.webp', 3840],
  '/team/swarupa.webp': ['/4k/team/swarupa-1600.webp', 1580, '/4k/team/swarupa.webp', 3792],
  '/team/sampurna.webp': ['/4k/team/sampurna-1600.webp', 1578, '/4k/team/sampurna.webp', 3788],
  '/team/parigya.webp': ['/4k/team/parigya-1600.webp', 1588, '/4k/team/parigya.webp', 3811],
  '/team/ritankar.webp': ['/team/ritankar.webp', 1403, '/4k/team/ritankar.webp', 3749],
  '/team/subhamita.webp': ['/4k/team/subhamita-1600.webp', 1580, '/4k/team/subhamita.webp', 3793],
  '/team/adrija.webp': ['/4k/team/adrija-1600.webp', 1582, '/4k/team/adrija.webp', 3798],
  '/prizes/duo.webp': ['/prizes/duo.webp', 1360, '/4k/prizes/duo.webp', 3840],
  '/prizes/first.webp': ['/prizes/first.webp', 1400, '/4k/prizes/first.webp', 3840],
  '/prizes/girl.webp': ['/prizes/girl.webp', 945, '/4k/prizes/girl.webp', 3299],
  '/prizes/second.webp': ['/prizes/second.webp', 1400, '/4k/prizes/second.webp', 3840],
  '/prizes/sheep.webp': ['/4k/prizes/sheep-1600.webp', 1054, '/4k/prizes/sheep.webp', 2530],
  '/prizes/third.webp': ['/prizes/third.webp', 1400, '/4k/prizes/third.webp', 3840],
  '/partners/builder-base.webp': ['/partners/builder-base.webp', 753, '/4k/partners/builder-base.webp', 3840],
  '/partners/debuggers-united.webp': ['/partners/debuggers-united.webp', 800, '/4k/partners/debuggers-united.webp', 3840],
  '/partners/engimitra.webp': ['/partners/engimitra.webp', 800, '/4k/partners/engimitra.webp', 3840],
  '/partners/eth-kolkata.webp': ['/partners/eth-kolkata.webp', 744, '/4k/partners/eth-kolkata.webp', 3840],
  '/partners/gdsc-rcciit.webp': ['/partners/gdsc-rcciit.webp', 800, '/4k/partners/gdsc-rcciit.webp', 3840],
  '/partners/ignitex.webp': ['/partners/ignitex.webp', 800, '/4k/partners/ignitex.webp', 3840],
  '/partners/nex.webp': ['/partners/nex.webp', 800, '/4k/partners/nex.webp', 3840],
  '/partners/rcctechz.webp': ['/4k/partners/rcctechz-800.webp', 800, '/4k/partners/rcctechz.webp', 3840],
  '/partners/the-code-bird.webp': ['/partners/the-code-bird.webp', 800, '/4k/partners/the-code-bird.webp', 3840],
  '/partners/titanium-robotics.webp': ['/partners/titanium-robotics.webp', 800, '/4k/partners/titanium-robotics.webp', 3840],
  '/1399882-white.png': ['/4k/1399882-white-800.webp', 800, '/4k/1399882-white.webp', 3840],
  '/diversion logo.png': ['/4k/diversion-logo-1600.webp', 1600, '/4k/diversion-logo.webp', 3840],
  '/diversion 6 logo.png': ['/4k/diversion-6-logo-1600.webp', 1600, '/4k/diversion-6-logo.webp', 3840],
  '/iem-logo.png': ['/iem-logo.png', 1132, '/4k/iem-logo.webp', 3840],
  '/uem-logo.png': ['/uem-logo.png', 1164, '/4k/uem-logo.webp', 3840],
  '/acm-logo.png': ['/acm-logo.png', 1320, '/4k/acm-logo.webp', 3840],
  '/loader logo.png': ['/4k/loader-logo-1600.webp', 1600, '/4k/loader-logo.webp', 3840],
  '/footer-diversion.webp': ['/footer-diversion.webp', 2162, '/4k/footer-diversion.webp', 3840],
  '/footer-skyline.png': ['/footer-skyline.png', 1821, '/4k/footer-skyline.webp', 3840],
  '/boygirl.png': ['/boygirl.png', 1601, '/4k/boygirl.webp', 3840],
}

// Attributes for an <img>. `sizes`: how wide it is shown. A file that is not in the list is used as it is
export function picture(file: string, sizes: string) {
  const image = IMAGES[file]
  if (!image) return { src: encodeURI(file) }
  const [small, smallWidth, large, largeWidth] = image
  return { sizes, srcSet: `${encodeURI(small)} ${smallWidth}w, ${large} ${largeWidth}w`, src: encodeURI(small) }
}

// The one file to use where the browser cannot choose by itself: `width` in px of the screen
export function pictureFor(file: string, width: number) {
  const image = IMAGES[file]
  if (!image) return encodeURI(file)
  return width > image[1] ? image[2] : encodeURI(image[0])
}
