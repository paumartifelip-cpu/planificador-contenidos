// Datos compartidos entre la página del canal y el planificador
(function () {
  const STORAGE_KEY = "yt_pau_channel_videos_v2";
  const BASE_VIDEO_COUNT = 504; // 534 vídeos totales del canal - 30 cargados

  // Vídeos reales del canal (orden: más recientes primero)
  const DEFAULT_VIDEOS = [
    ["whTlK6fX8SI", "Google Nano Banana 3: ¿Cómo usarlo? (TODO lo nuevo)", "8:59", "3 K", "hace 21 h", 22],
    ["P_GrFBp-aUg", "Cómo crear una serie con I-A con los MISMOS personajes: MAGI-2", "11:29", "477", "hace 12 d", 0],
    ["zXBoNCagkFo", "Cómo hacer tu primer anuncio barato con IA (sin experiencia)", "13:21", "207", "hace 13 d", 10],
    ["6loMcPsLLWs", "Cómo ganar dinero con Higgsfield: 40 ideas que casi nadie está usando", "17:27", "315", "hace 2 sem.", 0],
    ["HGl7NlQLouA", "Gemini Omni 1.2 Flash: 7 cosas que antes no podías hacer", "10:14", "487", "hace 2 sem.", 35],
    ["_klriNz3hBA", "Cómo hacer vídeos con Claude Fable 5.2: anuncios de tu producto paso a paso", "10:01", "292", "hace 2 sem.", 0],
    ["rYiLvo4y9w8", "Cómo hacer tu TELENOVELA DRAMA con IA en 4 pasos (sin cámara)", "13:47", "674", "hace 2 sem.", 25],
    ["B-05eMvwFEc", "Seedance 2.5 en 4K: cómo crear anuncios con IA con tu cara (paso a paso)", "10:28", "319", "hace 2 sem.", 10],
    ["Tr1PoC6EoGk", "Una semana de reels con IA en unos minutos (sin cámara y con tu cara)", "10:17", "418", "hace 2 sem.", 28],
    ["MoImOgRJpfg", "ChatGPT Astra 6.2 + Higgsfield: 5 cosas antes IMPOSIBLES", "11:12", "906", "hace 3 sem.", 0],
    ["WICY9pkRBRs", "Qué son Hydrogen, Argon y Carbon, los nuevos Gemini de Google", "8:09", "4,9 K", "hace 3 sem.", 100],
    ["xmFHTB8CHYI", "Cómo hacer vídeos de frutas virales con IA (paso a paso desde cero)", "11:54", "413", "hace 4 sem.", 10],
    ["Pq3IIZ0jALo", "Nuevo Google Flow con Gemini Omni 1.2 Flash: 10 cosas que antes no podías hacer", "24:07", "32 K", "hace 1 m", 0],
    ["VUme8be6JHE", "Google Pics: cambia el texto de cualquier foto (paso a paso)", "11:31", "1,1 K", "hace 1 m", 0],
    ["pzHNGBckiI4", "Google Gemini Habilidades (Skills): 50 nuevas que NO conoces", "18:22", "21 K", "hace 1 m", 0],
    ["BpexGkDrzn4", "Cómo hacer vídeos con IA de 30 segundos paso a paso (Kling 4.0)", "13:44", "507", "hace 1 m", 10],
    ["5eKLC5kDNxk", "Google Gemini Omni vs Veo 3.1, Kling 4.0 y Seedance 2.5: ¿Cuál gana?", "20:30", "1,7 K", "hace 1 m", 54],
    ["g1dEqF_FAf8", "Qué es Higgsfield Katana y cómo usarlo", "12:08", "654", "hace 1 m", 10],
    ["rQjaEciKElA", "Cómo crear un influencer con IA en 3 pasos (sin cámara)", "9:48", "1,3 K", "hace 1 m", 10],
    ["u-UAU8P-w10", "Cómo crear anuncios con IA para tu negocio (paso a paso)", "11:38", "857", "hace 1 m", 10],
    ["LFy4VtfReyw", "Google Gemini 4 Argon: 7 cosas que antes no podías hacer", "9:00", "32 K", "hace 1 m", 42],
    ["2TCVcFndXA4", "Qué son las Habilidades de Google Gemini (Skills)", "26:25", "90 K", "hace 1 m", 0],
    ["xUtWRFn8J2A", "Este es el nuevo Gemini Google Forms. Crea formularios en segundos.", "8:30", "11 K", "hace 2 m", 0],
    ["x7e6LXuOHVw", "Google Gemini 4 Argon: 5 novedades antes IMPOSIBLES", "8:18", "13 K", "hace 2 m", 0],
    ["-9qRg_GogGc", "Cómo prepararte para Google Gemini 4", "9:03", "8,6 K", "hace 2 m", 0],
    ["3Vegf524ibs", "Cómo hacer el VÍDEO de tu producto con IA (sin grabar). Nuevo Higgsfield", "12:05", "1,3 K", "hace 2 m", 0],
    ["UGXuPonOrTQ", "Nuevo Google Gemini Notebook: TODO LO NUEVO", "13:28", "23 K", "hace 2 m", 0],
    ["rVuMkYU5S_w", "Google Lyria 3.5: crea canciones con IA profesionales", "11:02", "1,7 K", "hace 3 m", 0],
    ["xC7ZL1qYMic", "Google Pics: 5 cosas que hace y ni Canva puede", "7:27", "28 K", "hace 3 m", 0],
    ["HBkZ8hIilE4", "Google Gemini 3.8 Flash: ¿Cómo usarlo?", "7:52", "13 K", "hace 3 m", 0],
  ].map(([ytId, title, duration, views, age, progress], i) => ({
    id: ytId, ytId, title, duration, views, age, progress,
    order: 1000 - i,
    thumb: `assets/thumbs/${ytId}.jpg`,
    visibility: "public",
  }));

  function loadVideos() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch {}
    return DEFAULT_VIDEOS.map((v) => ({ ...v }));
  }

  function saveVideos(videos) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(videos));
      return true;
    } catch {
      return false;
    }
  }

  // Añade (o actualiza) un vídeo planificado en la página del canal
  function upsertPlannedVideo(item) {
    const videos = loadVideos();
    const id = "plan-" + item.id;
    const maxOrder = videos.reduce((m, v) => Math.max(m, v.order || 0), 0);
    const existing = videos.find((v) => v.id === id);
    const video = {
      id,
      ytId: item.ytId || null,
      title: item.title,
      thumbTitle: item.thumbText || item.title,
      thumb: item.thumb || (item.ytId ? `https://i.ytimg.com/vi/${item.ytId}/hqdefault.jpg` : null),
      duration: item.duration || "10:00",
      views: existing ? existing.views : "0",
      age: item.status === "publicado" ? "publicado" : "planificado",
      visibility: item.visibility || "public",
      palette: (item.title || "").length,
      planned: item.status !== "publicado",
      order: existing ? existing.order : maxOrder + 1,
    };
    if (existing) Object.assign(existing, video);
    else videos.unshift(video);
    return saveVideos(videos);
  }

  window.Canal = { STORAGE_KEY, BASE_VIDEO_COUNT, DEFAULT_VIDEOS, loadVideos, saveVideos, upsertPlannedVideo };
})();
