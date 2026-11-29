const projects = [
  { title: "Business software", status: "In development", description: "Exploring intelligent customer assistance and practical business automation." },
  { title: "Payment technology", status: "Research stage", description: "Investigating better-value payments, dependable support and compatibility with existing business systems." },
  { title: "Railway technology", status: "In development", description: "Research and development in railway signalling simulation and model railway control." },
  { title: "Transport technology", status: "Research stage", description: "Exploring practical digital tools for transport and logistics." },
];

export default function CorporateHome() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-4">Skip to content</a>
      <header className="bg-slate-950 text-white">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-6 py-6">
          <a href="/" className="text-2xl font-bold tracking-widest">HEADCODE</a>
          <div className="flex flex-wrap gap-5 text-sm text-slate-200">
            <a href="#about">About</a><a href="#projects">Projects</a><a href="#partnerships">Partnerships</a><a href="#contact">Contact</a>
          </div>
        </nav>
      </header>
      <main id="main">
        <section className="bg-slate-950 text-white">
          <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
            <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-sky-300">UK technology and innovation</p>
            <h1 className="max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl">Building technology for a better tomorrow.</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">Developing practical digital solutions for businesses, transport and simulation.</p>
            <a href="#projects" className="mt-8 inline-block rounded-lg bg-sky-300 px-6 py-3 font-semibold text-slate-950 hover:bg-sky-200">Discover our projects</a>
          </div>
        </section>
        <section id="about" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-bold">About Headcode</h2>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-700">Headcode is a UK technology venture exploring practical, reliable and accessible software. Our approach puts ease of use, value and customer experience at the centre of product development.</p>
        </section>
        <section id="projects" className="mx-auto max-w-6xl px-6 pb-16">
          <h2 className="mb-8 text-3xl font-bold">Our areas of innovation</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {projects.map(project => <article key={project.title} className="rounded-xl border border-slate-200 bg-white p-7">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-sky-800">{project.status}</p>
              <h3 className="text-xl font-semibold">{project.title}</h3>
              <p className="mt-3 leading-relaxed text-slate-700">{project.description}</p>
            </article>)}
          </div>
          <p className="mt-5 text-sm text-slate-600">Projects are at different stages of research and development. Payment technology is a research initiative, not an available payment service.</p>
        </section>
        <section id="partnerships" className="bg-slate-200">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-3xl font-bold">Working together</h2>
            <p className="mt-4 max-w-3xl text-lg text-slate-700">We welcome discussions with businesses, technology providers and potential collaborators interested in developing practical digital solutions.</p>
          </div>
        </section>
        <section id="contact" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-bold">Contact Headcode</h2>
          <p className="mt-4 text-slate-700">For general business and partnership enquiries:</p>
          <a className="mt-3 inline-block break-all text-lg font-semibold text-sky-800 underline" href="mailto:steve@headcode.co.uk">steve@headcode.co.uk</a>
          <p className="mt-8 text-sm text-slate-600">Please do not include bank details or sensitive personal information in your initial enquiry.</p>
        </section>
      </main>
      <footer className="bg-slate-950 px-6 py-8 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 text-sm"><span>© {new Date().getFullYear()} Headcode · United Kingdom</span><a href="#contact">Contact</a></div>
      </footer>
    </div>
  );
}
