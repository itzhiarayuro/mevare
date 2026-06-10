# Comandos para subir Mevare a tu GitHub

Tu repositorio https://github.com/itzhiarayuro/mevare.git está vacío.  
Todo el código completo de la aplicación ya está construido en esta carpeta (`mevare/`).

Sigue estos pasos **exactamente** en tu terminal (en tu computadora local).

## Pasos recomendados

### Opción 1: Si todavía no tienes nada en tu carpeta local

```bash
# Clona tu repo (aunque esté vacío)
git clone https://github.com/itzhiarayuro/mevare.git

# Entra a la carpeta
cd mevare

# Copia o mueve todos los archivos que te di (la estructura completa que está aquí)
# O simplemente reemplaza el contenido de la carpeta clonada con lo que tenemos aquí.

# Luego ejecuta:
git add .
git commit -m "feat: MVP completo - Expo + Supabase tiempo real (Robledo/Medellín)"
git push -u origin main
```

### Opción 2: Si ya clonaste el repo vacío en tu máquina

```bash
cd mevare

# Asegúrate de que todos los archivos estén dentro de esta carpeta
# (copia la estructura completa que construimos)

git add .
git commit -m "feat: MVP inicial - Visualización en tiempo real de talleres + Supabase Realtime + listo para App Store"
git branch -M main
git push -u origin main
```

### Si te da error de "rejected" o "non-fast-forward"

Ejecuta esto:

```bash
git pull --rebase origin main
git push origin main
```

O (solo si estás 100% seguro de que quieres sobrescribir lo que hay en GitHub):

```bash
git push --force origin main
```

## Después de subir

Ve a https://github.com/itzhiarayuro/mevare y deberías ver:

- La carpeta `app/`
- `lib/useWorkshopsRealtime.ts`
- `docs/SUPABASE_SETUP.md`
- `app.json`, `eas.json`, etc.
- El `.gitignore` correcto

---

**¿Problemas?**  
Pégame aquí el error completo que te salga en la terminal y te doy la solución exacta.
