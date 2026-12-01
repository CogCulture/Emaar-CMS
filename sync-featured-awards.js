const FEATURED_AWARDS_TYPE = 'sections.featured-awards';

async function ensureFeaturedAwardsTables(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS components_sections_featured_awards (
      id serial PRIMARY KEY,
      title varchar(255),
      kicker varchar(255),
      cta_label varchar(255),
      cta_href varchar(255)
    )
  `);

  await client.query(`
    CREATE TABLE IF NOT EXISTS components_sections_featured_awards_components (
      id serial PRIMARY KEY,
      entity_id integer,
      component_id integer,
      component_type varchar(255),
      field varchar(255),
      "order" double precision
    )
  `);
}

async function upsertFeaturedAwards(client, { pageSlug = 'home', data = {}, order } = {}) {
  await ensureFeaturedAwardsTables(client);

  const pageRes = await client.query('SELECT id FROM pages WHERE slug = $1', [pageSlug]);
  if (pageRes.rows.length === 0) {
    console.warn(`Featured awards skipped: page not found (${pageSlug})`);
    return;
  }
  const pageId = pageRes.rows[0].id;

  const fields = {
    title: data.title || 'FEATURED AWARDS',
    kicker: data.nav || data.kicker || 'Recognition',
    cta_label: data.cta_label || data.cta?.label || 'View more',
    cta_href: data.cta_href || data.cta?.href || '/about-emaar/awards',
  };

  const existing = await client.query(
    `SELECT component_id FROM pages_components
     WHERE entity_id = $1 AND component_type = $2 AND field = 'contentSections'
     ORDER BY id LIMIT 1`,
    [pageId, FEATURED_AWARDS_TYPE]
  );

  let componentId;
  if (existing.rows.length > 0) {
    componentId = existing.rows[0].component_id;
    await client.query(
      `UPDATE components_sections_featured_awards
       SET title = $1, kicker = $2, cta_label = $3, cta_href = $4
       WHERE id = $5`,
      [fields.title, fields.kicker, fields.cta_label, fields.cta_href, componentId]
    );
    console.log(`Updated ${FEATURED_AWARDS_TYPE} on page ${pageSlug}`);
  } else {
    const ins = await client.query(
      `INSERT INTO components_sections_featured_awards (title, kicker, cta_label, cta_href)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [fields.title, fields.kicker, fields.cta_label, fields.cta_href]
    );
    componentId = ins.rows[0].id;

    let linkOrder = order;
    if (linkOrder == null) {
      const maxRes = await client.query(
        `SELECT COALESCE(MAX("order"), 0) + 1 AS next_order FROM pages_components
         WHERE entity_id = $1 AND field = 'contentSections'`,
        [pageId]
      );
      linkOrder = Number(maxRes.rows[0].next_order);
    }

    await client.query(
      `INSERT INTO pages_components (entity_id, component_id, component_type, field, "order")
       VALUES ($1, $2, $3, 'contentSections', $4)`,
      [pageId, componentId, FEATURED_AWARDS_TYPE, linkOrder]
    );
    console.log(`Inserted ${FEATURED_AWARDS_TYPE} on page ${pageSlug} at order ${linkOrder}`);
  }

  const items = Array.isArray(data.items) ? data.items : [];

  await client.query(
    `DELETE FROM components_sections_featured_awards_components
     WHERE entity_id = $1 AND field = 'items'`,
    [componentId]
  );

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i] || {};
    const itemRes = await client.query(
      'INSERT INTO components_elements_award_items (title, by) VALUES ($1, $2) RETURNING id',
      [item.title || '', item.by || '']
    );
    await client.query(
      `INSERT INTO components_sections_featured_awards_components
         (entity_id, component_id, component_type, field, "order")
       VALUES ($1, $2, 'elements.award-item', 'items', $3)`,
      [componentId, itemRes.rows[0].id, i + 1]
    );
  }

  console.log(`Synced ${items.length} award item(s) for page ${pageSlug}`);
}

module.exports = { FEATURED_AWARDS_TYPE, ensureFeaturedAwardsTables, upsertFeaturedAwards };
