<script lang="ts">
  let { name, size = 22 }: { name: string; size?: number } = $props();

  // Контурные значки в сетке 24, в духе значков портала
  const paths: Record<string, string> = {
    records: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4',
    home: 'M4 11l8-7 8 7v9H4zM9 20v-6h6v6M12 8v3M10.5 9.5h3',
    history: 'M12 4a8 8 0 1 1-7.4 5M4 4v5h5M12 8v4l3 2',
    payments: 'M3 7h18v12H3zM3 11h18M7 15h4',
    dispans: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
    bonuses: 'M7 17L17 7M8 9a1.5 1.5 0 1 0 0-.01M16 16a1.5 1.5 0 1 0 0-.01',
    referrals: 'M4 8h14l-3-3M20 16H6l3 3',
    prescriptions: 'M7 4h10v16H7zM10 9h4M10 13h4M4 7v13h10',
    reports: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
    benefits: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
    surveys: 'M5 4h14v16H5zM8 9l1 1 2-2M13 9h3M8 15l1 1 2-2M13 15h3',
    documents: 'M4 6h6l2 2h8v11H4z',
    plans: 'M3 6h18v12H3zM8 11a1.5 1.5 0 1 0 0-.01M5.5 15.5c.6-1.5 4.4-1.5 5 0M14 10h4M14 14h4',
    notices: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4',
    vaccines: 'M14 4l6 6M17 7l-9 9-4 4M8 10l6 6M11 7l6 6',
    favorites: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z',
    monitoring: 'M3 13h4l2-6 4 12 2-6h6',
    profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.600-6 8-6s8 2 8 6',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
    arrow: 'M4 12h15M13 6l6 6-6 6',
    back: 'M20 12H5M11 6l-6 6 6 6',
    close: 'M6 6l12 12M18 6L6 18',
    phone: 'M6 3h4l2 5-2.500 1.500a11 11 0 0 0 5 5L16 12l5 2v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
    mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
    star: 'M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z',
    pin: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
    video: 'M3 7h12v10H3zM15 11l6-3v8l-6-3',
    plus: 'M12 5v14M5 12h14',
    check: 'M5 12l5 5 9-10',
    download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    exit: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    chat: 'M4 5h16v11H9l-5 4z',
    menu: 'M4 7h16M4 12h16M4 17h16',
    calendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  };
</script>

<svg class="shrink-0" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d={paths[name] ?? paths.info} />
</svg>
