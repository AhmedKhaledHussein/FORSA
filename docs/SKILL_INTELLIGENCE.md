# FORSA Skill Intelligence

## Current production catalogue

The database currently contains a curated bilingual starter taxonomy:
- 23 professional domains
- 93 specializations
- 798 curated skill/tool/competency concepts
- 773 de-duplicated relationship edges
- 19 starter role profiles (82 role-to-skill links)

This is an extensible starter catalogue, not a claim that every skill in the world is already present.

## Official source expansion

The repository includes scripts/ingest-official-skill-sources.py to merge publisher exports into the same JSON format used by the Admin importer.

### ESCO v1.2.1

Download the English and Arabic classification CSV packages from:
https://esco.ec.europa.eu/en/use-esco/download

Select ESCO v1.2.1, classification, CSV, and languages en and ar. The portal asks users to accept its privacy statement and provide an email address to receive the generated download link. ESCO describes 13,939 skills linked to 3,039 occupations across 28 languages. Follow the publisher's current terms and attribution instructions.

### O*NET 31.0

Download the O*NET 31.0 tabular database from:
https://www.onetcenter.org/database.html

The importer recognizes Skills.txt, Essential Skills.txt, Transferable Skills.txt, Knowledge.txt, Abilities.txt, Technology Skills.txt, Software Skills.txt and Occupation Data.txt.

O*NET 31.0 downloadable database files are licensed under CC BY 4.0 except for listed exceptions. Include the O*NET 31.0 and U.S. Department of Labor attribution and indicate modifications when redistributing adapted data.

## Import steps

1. Extract ESCO CSV files into data/source_imports/esco/.
2. Extract O*NET tabular text files into data/source_imports/onet/.
3. Run:

python3 scripts/ingest-official-skill-sources.py \
  --taxonomy data/forrsa_skill_taxonomy.json \
  --esco-dir data/source_imports/esco \
  --onet-dir data/source_imports/onet \
  --output data/forrsa_skill_taxonomy.expanded.json

4. Review the import report, source IDs, duplicate labels and category assignments.
5. Promote the reviewed expanded JSON to data/forrsa_skill_taxonomy.json and commit it.
6. Open Admin → Skill Intelligence → Import starter taxonomy. The importer upserts domains, categories, skills, relations and role profiles in batches. It does not delete existing catalogue rows or user profile skills.

## Relationship semantics

- related_to: discovery relevance, not a prerequisite.
- commonly_used_with: skills/tools commonly used together.
- part_of: a concept belongs to a broader concept.
- prerequisite: only when a defensible dependency exists.
- advanced_to / progression: suggested learning progression, not mandatory.
- alternative_to: alternative tools or approaches.
- specialization_of: a narrower specialization.

Do not translate a source's generic related edge into a prerequisite. Preserve source URIs, release and original relation types for auditability.
