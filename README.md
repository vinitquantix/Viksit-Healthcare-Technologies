# Viksit Healthcare Technologies

A web-based hospital management platform built as a student project to organize common hospital workflows.

## Modules represented in the project
- Patient appointment booking and token/live queue workflow
- Bed management
- Blood bank management
- Pharmacy and pharmacy sales
- Ambulance booking requests (request management; no GPS tracking)
- Hospital administration dashboard and finance/operations views

## Technology
- Frontend: React.js, Tailwind CSS
- Backend: Node.js, Express.js
- Persistence: local JSON files in the backend data directory

## Run locally
Check `frontend/package.json` and `backend/package.json` for the available scripts. Install dependencies in each folder with `npm install`, then start the backend and frontend using their package scripts.

## Security note
This archive is prepared without `.env` files, dependency folders, or populated patient/finance records. Before publishing, review the source for secrets and ensure no real personal or patient information is added. Configure credentials and environment variables locally; never commit secrets.

## Project status
Student project. Review and test locally before deployment or use with real patient data.
