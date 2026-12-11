// Sección 8: Organizaciones criminales
(function () {
  const k = (f, fmt) => (el) => G.text(el, ['org_kpi'], () => { const v = dash.data('org_kpi').data[0][f]; return v == null ? '—' : fmt(v); });
  dash.draw('o_rel', k('relatos_nombrada', G.int));
  dash.draw('o_pct', k('pct_nombrada', G.pct));
  dash.draw('o_dist', k('orgs_distintas', G.int));
  dash.draw('o_trans', k('pct_transnacional', G.pct0));
  dash.draw('o_regla', k('pct_solo_relato', G.pct0));
  dash.draw('o_top3', k('pct_top3', G.pct0));

  dash.draw('org_bar', (el) => {
    if (!G.ready(el, ['orgs'])) return;
    const rows = dash.data('orgs').data;
    G.hbar(el, rows, { label: (r) => r.organizacion, keys: ['registrado', 'extraido_regla'], colors: [G.oc[0], G.oc[1]], aria: 'Relatos por organización',
      end: (r) => `${G.int(r.relatos)} · c=${G.d2(r.conf_media)}`,
      tip: (r) => [r.organizacion, r.tipologia, `${G.int(r.relatos)} relatos`, `registrado ${G.int(r.registrado)} · extraído_regla ${G.int(r.extraido_regla)}`, `Confianza media ${G.d2(r.conf_media)}`] });
  });
  dash.draw('org_tipo', (el) => {
    if (!G.ready(el, ['org_tipo'])) return;
    G.hbar(el, dash.data('org_tipo').data, { label: (r) => r.tipologia, value: 'relatos', colors: [G.oc[3]], aria: 'Relatos por tipología',
      end: (r) => `${G.int(r.relatos)} · ${G.int(r.organizaciones)} org.`, tip: (r) => [r.tipologia, `${G.int(r.relatos)} relatos`, `${G.int(r.organizaciones)} organizaciones o categorías`] });
  });
  dash.draw('org_mes', (el) => {
    if (!G.ready(el, ['org_mes'])) return;
    const rows = dash.data('org_mes').data;
    G.ts(el, { months: rows.map((r) => r.mes), ymax: Math.max(3, d3.max(rows, (r) => r.relatos)), aria: 'Relatos con organización nombrada por mes',
      bars: [{ color: G.oc[3], points: rows.map((r) => ({ mes: r.mes, v: r.relatos, dim: r.estado !== 'completo' })) }],
      tip: (m) => { const r = rows.find((x) => x.mes === m); return [G.mesLargo(m), `${G.int(r.relatos)} relatos con organización`, r.estado]; } });
  });
  dash.draw('org_tabla', (tb) => {
    if (!G.ready(tb, ['orgs'], { tag: 'tr' })) return;
    tb.replaceChildren();
    const rows = dash.data('orgs').data;
    if (!rows.length) return G.emptyRow(tb, 9, 'Sin organizaciones nombradas en la selección.');
    rows.forEach((r) => {
      const tr = document.createElement('tr');
      G.td(tr, r.organizacion); G.td(tr, r.tipologia); G.td(tr, G.int(r.relatos), 1); G.td(tr, G.d2(r.conf_media), 1); G.td(tr, G.pct0(r.pct_genera), 1);
      G.td(tr, r.fenomenos); G.td(tr, r.territorios); G.td(tr, r.mecanismos); G.td(tr, r.periodo);
      tb.appendChild(tr);
    });
  });

  // ---- Pestaña «Mapa por organización» ----
  const P = () => dash.params();
  const vista = () => (P().org_vista === 'impacto' ? 'impacto' : 'densidad');
  const kpiMapa = () => { const d = dash.data('org_mapa_kpi'); return d.status === 'ok' ? d.data[0] : {}; };
  const modoFen = () => { const k = kpiMapa(); return vista() === 'impacto' && k.fenomeno && k.fenomeno !== '__pred__' ? 'fen' : vista() === 'impacto' ? 'pred' : 'dens'; };

  dash.draw('sel_org_mapa', (sel) => {
    const o = dash.data('org_opciones');
    const opts = o.status === 'ok' ? o.data.map((r) => [r.clave, `${r.organizacion} · ${G.int(r.relatos)} relatos`]) : [];
    if (!opts.length) opts.push(['', 'Sin organizaciones nombradas en la selección']);
    if (document.activeElement !== sel) G.setSel(sel, opts, kpiMapa().clave || '');
    sel.onchange = () => dash.setParams({ org_sel: sel.value });
  });
  dash.draw('sel_org_fen', (sel) => {
    const f = dash.data('org_fen');
    const opts = f.status === 'ok' ? f.data.map((r) => [r.fenomeno, `${r.fenomeno} · ${G.int(r.relatos)} (${G.pct0(r.pct)})`]) : [];
    if (opts.length) opts.unshift(['__pred__', 'Fenómeno predominante en cada zona']);
    else opts.push(['', 'Sin fenómenos identificados']);
    if (document.activeElement !== sel) G.setSel(sel, opts, kpiMapa().fenomeno || '');
    sel.onchange = () => dash.setParams({ org_fen: sel.value });
  });
  document.querySelectorAll('#sel-org-vista').forEach((sel) => {
    sel.value = vista();
    sel.addEventListener('change', () => dash.setParams({ org_vista: sel.value }));
  });
  // Mostrar u ocultar los controles y textos que dependen de la visualización elegida.
  dash.onData(() => {
    const imp = vista() === 'impacto';
    document.querySelectorAll('#sel-org-vista').forEach((s) => { if (document.activeElement !== s) s.value = vista(); });
    document.querySelectorAll('#org-fen-lbl, #org-vista-impacto').forEach((e) => { if (e.hidden === imp) e.hidden = !imp; });
    document.querySelectorAll('#org-vista-densidad').forEach((e) => { if (e.hidden !== imp) e.hidden = imp; });
    const conFen = modoFen() === 'fen';
    document.querySelectorAll('#org-zonas-fen').forEach((e) => { if (e.hidden === conFen) e.hidden = !conFen; });
  });

  dash.draw('org_mapa_res', (el) => G.text(el, ['org_mapa_kpi'], () => {
    const k = kpiMapa();
    if (!k.relatos) return 'Ninguna organización nombrada en los relatos del periodo y territorio elegidos.';
    let t = `${k.organizacion}: ${G.int(k.relatos)} ${k.relatos === 1 ? 'relato' : 'relatos'} en la selección; ${G.int(k.con_territorio)} con territorio identificado, en ${G.int(k.dptos)} ${k.dptos === 1 ? 'departamento' : 'departamentos'} y ${G.int(k.mpios)} ${k.mpios === 1 ? 'municipio' : 'municipios'}`;
    t += k.sin_territorio ? ` (${G.int(k.sin_territorio)} sin territorio no aparecen en el mapa).` : '.';
    if (modoFen() === 'fen') t += ` «${k.fenomeno}» aparece en ${G.int(k.relatos_fen)} de ellos (${G.pct0(k.relatos_fen / k.relatos)}).`;
    return t;
  }));

  dash.draw('org_mapa', (el) => {
    if (!G.ready(el, ['org_zonas', 'org_mpios', 'geo', 'org_fen'])) return;
    const fc = dash.data('geo').data, zonas = dash.data('org_zonas').data, mpios = dash.data('org_mpios').data;
    const modo = modoFen();
    const w = G.width(el), h = Math.round(Math.min(560, Math.max(360, w * 1.15)));
    const main = { type: 'FeatureCollection', features: fc.features.filter((f) => f.properties.dpto_cod !== '88') };
    const proj = d3.geoMercator().fitExtent([[6, 6], [w - 6, h - 40]], main);
    const path = d3.geoPath(proj);
    const k = kpiMapa();
    const svg = G.svg(el, w, h, `Mapa de concentración de ${k.organizacion || 'la organización'}`);
    const tip = G.tip(el);
    const by = new Map(zonas.map((r) => [r.dpto_cod, r]));
    const val = (r) => (modo === 'fen' ? r.relatos_fen || 0 : r.relatos);
    const vmax = d3.max(zonas, val) || 1;
    const hue = modo === 'fen' ? G.oc[2] : G.oc[0];
    // Fenómeno predominante: colores fijos por fenómeno según su frecuencia en la organización (5 + «Otros»).
    const fenes = dash.data('org_fen').data.map((f) => f.fenomeno);
    const C = dash.colors || G.oc;
    const catColor = (f) => { const i = fenes.indexOf(f); return i >= 0 && i < 5 ? C[i] : 'var(--cds-chart-muted)'; };
    const tipZona = (r) => {
      const l = [r.dpto, `${G.int(r.relatos)} ${r.relatos === 1 ? 'relato' : 'relatos'} con la organización (${G.pct0(r.pct_org)} de la organización)`,
        `${G.pct(r.pct_dpto || 0)} de los ${G.int(r.relatos_dpto)} relatos del departamento`];
      if (modo === 'fen') l.push(`${G.int(r.relatos_fen)} con ${r.fenomeno} (${G.pct0(r.pct_fen)})`);
      else l.push(`Predomina: ${r.fen_predominante}`);
      l.push(`Municipios: ${r.municipios}`);
      if (r.relatos < 3) l.push('Pocos relatos: interpretar con cautela');
      return l;
    };
    svg.append('g').selectAll('path').data(main.features).join('path').attr('d', path)
      .style('stroke', 'var(--color-border-line)').attr('stroke-width', 0.7)
      .style('fill', (f) => { const r = by.get(f.properties.dpto_cod); if (!r || !val(r)) return 'var(--color-panel)'; return modo === 'pred' ? catColor(r.fen_predominante) : hue; })
      .attr('fill-opacity', (f) => { const r = by.get(f.properties.dpto_cod); if (!r || !val(r)) return 1; return modo === 'pred' ? 0.85 : 0.15 + 0.8 * Math.sqrt(val(r) / vmax); })
      .on('pointermove', (ev, f) => { const r = by.get(f.properties.dpto_cod); tip.show(ev, r ? tipZona(r) : [f.properties.nombre, 'Sin relatos de la organización']); })
      .on('pointerleave', () => tip.hide());
    // Municipios: círculos claros con borde oscuro, legibles sobre cualquier color de fondo.
    const mval = (d) => (modo === 'fen' ? d.relatos_fen || 0 : d.relatos);
    const pts = mpios.filter((d) => d.mpio_cod.slice(0, 2) !== '88' && mval(d) > 0);
    const rs = d3.scaleSqrt().domain([0, d3.max(pts, mval) || 1]).range([0, Math.min(20, w / 22)]);
    const rr = (d) => Math.max(3.5, rs(mval(d)));
    svg.append('g').selectAll('circle').data(pts).join('circle')
      .attr('cx', (d) => proj([d.lon, d.lat])[0]).attr('cy', (d) => proj([d.lon, d.lat])[1]).attr('r', rr)
      .style('fill', 'var(--color-bg)').attr('fill-opacity', 0.8).style('stroke', 'var(--color-fg)').attr('stroke-width', 1.2)
      .on('pointermove', (ev, d) => tip.show(ev, [`${d.mpio} (${d.mpio_cod})`, d.dpto, `${G.int(d.relatos)} ${d.relatos === 1 ? 'relato' : 'relatos'} con la organización`,
        modo === 'fen' ? `${G.int(d.relatos_fen)} con ${k.fenomeno}` : `Predomina: ${d.fen_predominante}`]))
      .on('pointerleave', () => tip.hide());
    svg.append('g').selectAll('text').data(pts.slice().sort((a, b) => mval(b) - mval(a)).slice(0, 4)).join('text').attr('class', 'lbl')
      .attr('x', (d) => proj([d.lon, d.lat])[0] + rr(d) + 3).attr('y', (d) => proj([d.lon, d.lat])[1] + 4)
      .text((d) => `${d.mpio} ${G.int(mval(d))}`);
    if (!zonas.length) svg.append('text').attr('class', 'lbl').attr('x', w / 2).attr('y', h / 2).attr('text-anchor', 'middle').text('Sin relatos con territorio para esta selección');
    // Leyenda
    const lg = d3.select(el).append('div').attr('class', 'gic-legend');
    if (modo === 'pred') {
      fenes.slice(0, 5).forEach((f, i) => { const s = lg.append('span'); s.append('i').attr('class', 'sw').style('background', C[i]); s.append('span').text(f); });
      if (fenes.length > 5) { const s = lg.append('span'); s.append('i').attr('class', 'sw').style('background', 'var(--cds-chart-muted)'); s.append('span').text('Otros'); }
    } else {
      lg.append('span').text(modo === 'fen' ? `Relatos con ${k.fenomeno}:` : 'Relatos con la organización:');
      const steps = [...new Set([1, Math.round(vmax / 2), vmax].filter((v) => v >= 1))];
      steps.forEach((v) => { const s = lg.append('span'); s.append('i').attr('class', 'sw').style('background', hue).style('opacity', 0.15 + 0.8 * Math.sqrt(v / vmax)); s.append('span').text(G.int(v)); });
    }
    const s = lg.append('span'); s.append('i').attr('class', 'dot').style('border-color', 'var(--color-fg)'); s.append('span').text('municipio (tamaño = relatos)');
  });

  dash.draw('org_zonas_tabla', (tb) => {
    if (!G.ready(tb, ['org_zonas'], { tag: 'tr' })) return;
    tb.replaceChildren();
    const rows = dash.data('org_zonas').data;
    const conFen = modoFen() === 'fen';
    if (!rows.length) return G.emptyRow(tb, conFen ? 6 : 5, 'Sin relatos con territorio identificado para esta organización en la selección.');
    rows.forEach((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.dpto_cod;
      G.td(tr, r.dpto); G.td(tr, G.int(r.relatos), 1); G.td(tr, G.pct0(r.pct_org), 1);
      if (conFen) G.td(tr, `${G.int(r.relatos_fen)} (${G.pct0(r.pct_fen)})`, 1);
      G.td(tr, r.fenomenos); G.td(tr, r.municipios);
      tb.appendChild(tr);
    });
  });
})();
