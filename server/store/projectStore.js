import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DATA_FILE = path.join(DATA_DIR, 'projects.json');

class ProjectStore {
  constructor() {
    this.projects = new Map();
    this.loadFromDisk();
  }

  loadFromDisk() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          list.forEach((p) => this.projects.set(p.id, p));
        }
      }
    } catch (err) {
      console.warn('Could not load saved projects:', err.message);
    }
  }

  persistToDisk() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify([...this.projects.values()], null, 2), 'utf-8');
    } catch (err) {
      console.warn('Could not persist projects:', err.message);
    }
  }

  listSummaries() {
    return [...this.projects.values()]
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .map((p) => ({
        id: p.id,
        projectName: p.projectName,
        courseCode: p.courseCode,
        repoUrl: p.repoInfo?.normalizedUrl,
        memberCount: p.analytics?.teamSummary?.memberCount || 0,
        teamAvgIndex: p.analytics?.teamSummary?.teamAvgIndex || 0,
        atRiskCount: p.analytics?.teamSummary?.atRiskCount || 0,
        isSample: Boolean(p.isSample),
        updatedAt: p.updatedAt,
      }));
  }

  getById(id) {
    return this.projects.get(id) || null;
  }

  save(project) {
    this.projects.set(project.id, project);
    this.persistToDisk();
    return project;
  }

  delete(id) {
    const deleted = this.projects.delete(id);
    if (deleted) this.persistToDisk();
    return deleted;
  }
}

export const projectStore = new ProjectStore();
