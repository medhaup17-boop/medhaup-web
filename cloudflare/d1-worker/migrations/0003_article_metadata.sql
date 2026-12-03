-- Additive publishing metadata. Existing content and publication state are preserved.
ALTER TABLE blog_posts ADD COLUMN author_name TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN author_url TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN reviewer_name TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN reviewer_url TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN reviewed_date TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN language TEXT NOT NULL DEFAULT 'Auto-detect'
  CHECK (language IN ('Auto-detect', 'English', 'Bengali', 'Bengali + English'));
