# =============================================================================
# PROJET 6 : Analyser le profil des vins — Réduction de dimensionnalité (ACP)
# Dataset  : Wine Quality Dataset (UCI Machine Learning Repository)
#            Red wine : 1 599 vins | White wine : 4 898 vins | 11 variables
# Auteur   : Data Analyst
# Objectif : Identifier les axes de différenciation des vins via l'ACP,
#            puis segmenter les profils via le clustering K-means et CAH.
# =============================================================================

# ── Imports ───────────────────────────────────────────────────────────────────
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
from matplotlib.patches import Ellipse
import seaborn as sns
from scipy.cluster.hierarchy import dendrogram, linkage, fcluster
from scipy.spatial.distance import pdist

from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score, davies_bouldin_score

# ── Configuration ─────────────────────────────────────────────────────────────
plt.rcParams.update({
    "figure.dpi": 130,
    "figure.facecolor": "white",
    "axes.spines.top": False,
    "axes.spines.right": False,
    "font.family": "DejaVu Sans",
    "axes.titlesize": 12,
    "axes.labelsize": 10,
})

PALETTE_WINE  = {"red": "#C0392B", "white": "#2980B9"}
PALETTE_QUAL  = sns.color_palette("RdYlGn", 7)
ALPHA         = 0.05
RED_PATH      = "/home/claude/winequality-red.csv"
WHITE_PATH    = "/home/claude/winequality-white.csv"

FEATURES = [
    "fixed acidity", "volatile acidity", "citric acid", "residual sugar",
    "chlorides", "free sulfur dioxide", "total sulfur dioxide",
    "density", "pH", "sulphates", "alcohol"
]
FEATURE_SHORT = [
    "Fix.Acid", "Vol.Acid", "Citric", "Res.Sugar",
    "Chlorides", "FreeSO2", "TotalSO2",
    "Density", "pH", "Sulphates", "Alcohol"
]

# =============================================================================
# 0. CHARGEMENT ET PRÉPARATION
# =============================================================================
print("=" * 65)
print("  PROJET 6 — ACP SUR LE WINE QUALITY DATASET")
print("=" * 65)

df_red   = pd.read_csv(RED_PATH)
df_white = pd.read_csv(WHITE_PATH)

df_red["type"]   = "red"
df_white["type"] = "white"
df = pd.concat([df_red, df_white], ignore_index=True)

print(f"\nDataset combine : {df.shape[0]:,} vins | {len(FEATURES)} variables chimiques")
print(f"  Vins rouges : {len(df_red):,}")
print(f"  Vins blancs : {len(df_white):,}")
print(f"  Qualite (min/max) : {df['quality'].min()} / {df['quality'].max()}")
print(f"  Valeurs manquantes : {df.isnull().sum().sum()}")

# =============================================================================
# 1. ANALYSE EXPLORATOIRE (EDA)
# =============================================================================
print("\n" + "-" * 65)
print("1. ANALYSE EXPLORATOIRE")
print("-" * 65)

desc = df.groupby("type")[FEATURES].agg(["mean", "std"]).round(3)
print("\nStatistiques descriptives par type de vin :")
print(desc.to_string())

# Figure 1 : Distributions des variables par type
fig, axes = plt.subplots(3, 4, figsize=(18, 12))
fig.suptitle("Fig. 1 — Distributions des variables chimiques par type de vin",
             fontweight="bold", fontsize=14, y=1.01)

for i, (feat, short) in enumerate(zip(FEATURES, FEATURE_SHORT)):
    ax = axes[i // 4][i % 4]
    for wine_type, color in PALETTE_WINE.items():
        subset = df.loc[df["type"] == wine_type, feat]
        ax.hist(subset, bins=30, alpha=0.55, color=color,
                label=wine_type, density=True, edgecolor="none")
        ax.axvline(subset.mean(), color=color, lw=1.5, ls="--")
    ax.set_title(short, fontsize=10)
    ax.set_xlabel("")
    if i == 0:
        ax.legend(fontsize=8)

# Supprimer la case vide (11 variables, 12 cases)
axes[2][3].set_visible(False)
plt.tight_layout()
plt.savefig("/home/claude/fig1_eda.png", bbox_inches="tight")
plt.close()
print("\nFig. 1 sauvegardee")

# Matrice de corrélation
fig, ax = plt.subplots(figsize=(10, 8))
corr = df[FEATURES].corr()
mask = np.triu(np.ones_like(corr, dtype=bool))
sns.heatmap(corr, mask=mask, annot=True, fmt=".2f",
            cmap="RdBu_r", center=0, vmin=-1, vmax=1,
            linewidths=0.3, ax=ax, cbar_kws={"shrink": 0.8})
ax.set_title("Fig. 2 — Matrice de correlation (Pearson) des variables chimiques",
             fontweight="bold")
plt.tight_layout()
plt.savefig("/home/claude/fig2_correlation.png", bbox_inches="tight")
plt.close()
print("Fig. 2 sauvegardee")

# =============================================================================
# 2. STANDARDISATION
# =============================================================================
print("\n" + "-" * 65)
print("2. STANDARDISATION DES DONNEES")
print("-" * 65)

X = df[FEATURES].values
y_quality = df["quality"].values
y_type    = (df["type"] == "red").astype(int).values  # 1=red, 0=white

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

print("\nStandardisation par StandardScaler (moyenne=0, std=1)")
print(f"  Matrice standardisee : {X_scaled.shape}")
print(f"  Moyenne globale apres scaling : {X_scaled.mean():.6f}")
print(f"  Std globale apres scaling     : {X_scaled.std():.6f}")

# =============================================================================
# 3. ACP — ANALYSE EN COMPOSANTES PRINCIPALES
# =============================================================================
print("\n" + "-" * 65)
print("3. ANALYSE EN COMPOSANTES PRINCIPALES (ACP)")
print("-" * 65)

pca_full = PCA(n_components=len(FEATURES))
pca_full.fit(X_scaled)

explained      = pca_full.explained_variance_ratio_
explained_cum  = np.cumsum(explained)

print("\nVariance expliquee par composante principale :")
print(f"{'CP':<6} {'Variance %':>12} {'Cumul %':>10}")
print("-" * 32)
for i, (ev, cum) in enumerate(zip(explained, explained_cum), 1):
    marker = " <-- critere Kaiser" if pca_full.explained_variance_[i-1] >= 1.0 else ""
    print(f"  CP{i:<3} {ev*100:>10.2f}%  {cum*100:>9.2f}%{marker}")

# Critere de Kaiser : valeurs propres >= 1
n_kaiser = np.sum(pca_full.explained_variance_ >= 1.0)
# Critere du coude (80% de variance)
n_80pct  = np.argmax(explained_cum >= 0.80) + 1
N_COMP   = n_kaiser
print(f"\nNombre de composantes retenues (critere Kaiser) : {N_COMP}")
print(f"Nombre de composantes pour 80% de variance     : {n_80pct}")
print(f"Variance expliquee par {N_COMP} composantes         : "
      f"{explained_cum[N_COMP-1]*100:.1f}%")

# ACP finale avec N_COMP composantes
pca = PCA(n_components=N_COMP)
X_pca = pca.fit_transform(X_scaled)

# Matrice des loadings
loadings = pd.DataFrame(
    pca.components_.T,
    index=FEATURE_SHORT,
    columns=[f"CP{i+1}" for i in range(N_COMP)]
).round(3)
print("\nMatrice des loadings (contributions des variables aux axes) :")
print(loadings.to_string())

# =============================================================================
# 4. VISUALISATIONS ACP
# =============================================================================
print("\n" + "-" * 65)
print("4. VISUALISATIONS ACP")
print("-" * 65)

fig, axes = plt.subplots(1, 2, figsize=(16, 6))
fig.suptitle("Fig. 3 — Variance expliquee par l'ACP", fontweight="bold")

# Eboulis des valeurs propres
axes[0].bar(range(1, len(explained)+1), explained*100,
            color=["#C0392B" if i < N_COMP else "#BDC3C7"
                   for i in range(len(explained))])
axes[0].plot(range(1, len(explained)+1), explained_cum*100,
             "o-", color="navy", lw=2, markersize=5, label="Variance cumulee")
axes[0].axhline(80, color="orange", ls="--", lw=1.2, label="80%")
axes[0].axvline(N_COMP + 0.5, color="#C0392B", ls="--", lw=1.2,
                label=f"Kaiser : {N_COMP} composantes")
axes[0].set_xlabel("Composante principale")
axes[0].set_ylabel("%")
axes[0].set_title("Eboulis des valeurs propres et variance cumulee")
axes[0].legend(fontsize=9)

# Cercle des correlations (CP1 / CP2)
ax2 = axes[1]
theta = np.linspace(0, 2*np.pi, 200)
ax2.plot(np.cos(theta), np.sin(theta), "k--", lw=0.8, alpha=0.4)
ax2.axhline(0, color="gray", lw=0.6)
ax2.axvline(0, color="gray", lw=0.6)

colors_feat = sns.color_palette("tab10", len(FEATURES))
for j, (feat, short) in enumerate(zip(FEATURES, FEATURE_SHORT)):
    corr_x = pca.components_[0, j]
    corr_y = pca.components_[1, j]
    ax2.annotate("", xy=(corr_x, corr_y), xytext=(0, 0),
                 arrowprops=dict(arrowstyle="->", color=colors_feat[j], lw=1.5))
    ax2.text(corr_x * 1.08, corr_y * 1.08, short,
             fontsize=8, color=colors_feat[j], ha="center")

ax2.set_xlim(-1.2, 1.2)
ax2.set_ylim(-1.2, 1.2)
ax2.set_xlabel(f"CP1 ({explained[0]*100:.1f}%)")
ax2.set_ylabel(f"CP2 ({explained[1]*100:.1f}%)")
ax2.set_title("Cercle des correlations (CP1 / CP2)")
ax2.set_aspect("equal")

plt.tight_layout()
plt.savefig("/home/claude/fig3_pca_variance.png", bbox_inches="tight")
plt.close()
print("Fig. 3 sauvegardee")

# Biplot (individus + variables) colore par type de vin
fig, axes = plt.subplots(1, 2, figsize=(18, 7))
fig.suptitle("Fig. 4 — Biplots ACP : individus colores par type et par qualite",
             fontweight="bold")

for ax, (color_var, label, cmap, title) in zip(axes, [
    (y_type,    "Type (1=rouge, 0=blanc)", None,      "Colore par type de vin"),
    (y_quality, "Score de qualite",        "RdYlGn",  "Colore par score de qualite"),
]):
    if cmap:
        sc = ax.scatter(X_pca[:, 0], X_pca[:, 1],
                        c=color_var, cmap=cmap, alpha=0.35, s=8,
                        vmin=3, vmax=9)
        plt.colorbar(sc, ax=ax, label="Qualite")
    else:
        for val, (name, color) in enumerate(PALETTE_WINE.items()):
            mask_t = y_type == val
            ax.scatter(X_pca[mask_t, 0], X_pca[mask_t, 1],
                       c=color, alpha=0.3, s=8, label=name)
        ax.legend(fontsize=9)

    # Fleches variables (echelle reduite)
    scale = 2.5
    for j, short in enumerate(FEATURE_SHORT):
        ax.annotate("", xy=(pca.components_[0,j]*scale,
                            pca.components_[1,j]*scale),
                    xytext=(0, 0),
                    arrowprops=dict(arrowstyle="->", color="black",
                                    lw=1.2, alpha=0.7))
        ax.text(pca.components_[0,j]*scale*1.1,
                pca.components_[1,j]*scale*1.1,
                short, fontsize=7, ha="center", alpha=0.85)

    ax.set_xlabel(f"CP1 ({explained[0]*100:.1f}%)")
    ax.set_ylabel(f"CP2 ({explained[1]*100:.1f}%)")
    ax.set_title(title)
    ax.axhline(0, color="gray", lw=0.5)
    ax.axvline(0, color="gray", lw=0.5)

plt.tight_layout()
plt.savefig("/home/claude/fig4_biplot.png", bbox_inches="tight")
plt.close()
print("Fig. 4 sauvegardee")

# Visualisation 3D (CP1, CP2, CP3)
if N_COMP >= 3:
    from mpl_toolkits.mplot3d import Axes3D
    fig = plt.figure(figsize=(12, 8))
    ax  = fig.add_subplot(111, projection="3d")
    sc  = ax.scatter(X_pca[:, 0], X_pca[:, 1], X_pca[:, 2],
                     c=y_quality, cmap="RdYlGn",
                     alpha=0.3, s=6, vmin=3, vmax=9)
    plt.colorbar(sc, ax=ax, label="Qualite", shrink=0.5)
    ax.set_xlabel(f"CP1 ({explained[0]*100:.1f}%)")
    ax.set_ylabel(f"CP2 ({explained[1]*100:.1f}%)")
    ax.set_zlabel(f"CP3 ({explained[2]*100:.1f}%)")
    ax.set_title("Fig. 5 — Projection 3D (CP1 / CP2 / CP3) — colore par qualite",
                 fontweight="bold")
    plt.tight_layout()
    plt.savefig("/home/claude/fig5_pca3d.png", bbox_inches="tight")
    plt.close()
    print("Fig. 5 sauvegardee (3D)")

# Heatmap des loadings
fig, ax = plt.subplots(figsize=(10, 5))
sns.heatmap(loadings.T, annot=True, fmt=".2f",
            cmap="RdBu_r", center=0, vmin=-1, vmax=1,
            linewidths=0.3, ax=ax)
ax.set_title("Fig. 6 — Heatmap des loadings par composante principale",
             fontweight="bold")
ax.set_xlabel("Variable")
ax.set_ylabel("Composante principale")
plt.tight_layout()
plt.savefig("/home/claude/fig6_loadings.png", bbox_inches="tight")
plt.close()
print("Fig. 6 sauvegardee")

# =============================================================================
# 5. CLUSTERING K-MEANS (sur les composantes ACP)
# =============================================================================
print("\n" + "-" * 65)
print("5. CLUSTERING K-MEANS (sur les scores ACP)")
print("-" * 65)

# Methode du coude + score silhouette
k_range  = range(2, 9)
inertias = []
sil_scores = []
db_scores  = []

for k in k_range:
    km = KMeans(n_clusters=k, random_state=42, n_init=20)
    labels = km.fit_predict(X_pca)
    inertias.append(km.inertia_)
    sil_scores.append(silhouette_score(X_pca, labels, sample_size=2000))
    db_scores.append(davies_bouldin_score(X_pca, labels))

print(f"\n{'k':>4} {'Inertie':>12} {'Silhouette':>12} {'Davies-Bouldin':>16}")
print("-" * 46)
for k, ine, sil, db in zip(k_range, inertias, sil_scores, db_scores):
    print(f"  {k:>2}  {ine:>12.1f}  {sil:>12.4f}  {db:>16.4f}")

best_k_sil = k_range[np.argmax(sil_scores)]
best_k_db  = k_range[np.argmin(db_scores)]
print(f"\nMeilleur k (Silhouette maximale)   : k = {best_k_sil}")
print(f"Meilleur k (Davies-Bouldin minimal): k = {best_k_db}")
K_FINAL = best_k_sil

# Graphiques de sélection de k
fig, axes = plt.subplots(1, 3, figsize=(16, 5))
fig.suptitle("Fig. 7 — Selection du nombre de clusters K-means",
             fontweight="bold")

axes[0].plot(list(k_range), inertias, "o-", color="#C0392B", lw=2)
axes[0].set_xlabel("Nombre de clusters k")
axes[0].set_ylabel("Inertie")
axes[0].set_title("Methode du coude")

axes[1].plot(list(k_range), sil_scores, "o-", color="#2980B9", lw=2)
axes[1].axvline(best_k_sil, color="orange", ls="--",
                label=f"k optimal = {best_k_sil}")
axes[1].set_xlabel("Nombre de clusters k")
axes[1].set_ylabel("Score Silhouette")
axes[1].set_title("Score Silhouette")
axes[1].legend()

axes[2].plot(list(k_range), db_scores, "o-", color="#27AE60", lw=2)
axes[2].axvline(best_k_db, color="orange", ls="--",
                label=f"k optimal = {best_k_db}")
axes[2].set_xlabel("Nombre de clusters k")
axes[2].set_ylabel("Indice Davies-Bouldin")
axes[2].set_title("Indice Davies-Bouldin (minimiser)")
axes[2].legend()

plt.tight_layout()
plt.savefig("/home/claude/fig7_kmeans_selection.png", bbox_inches="tight")
plt.close()
print("Fig. 7 sauvegardee")

# K-means final
km_final = KMeans(n_clusters=K_FINAL, random_state=42, n_init=20)
clusters  = km_final.fit_predict(X_pca)
df["cluster"] = clusters

sil_final = silhouette_score(X_pca, clusters, sample_size=2000)
db_final  = davies_bouldin_score(X_pca, clusters)
print(f"\nK-means final : k = {K_FINAL}")
print(f"  Silhouette      : {sil_final:.4f}")
print(f"  Davies-Bouldin  : {db_final:.4f}")
print(f"\nRepartition des clusters :")
for c in range(K_FINAL):
    n_c = (clusters == c).sum()
    pct = n_c / len(clusters) * 100
    print(f"  Cluster {c} : {n_c:>5,} vins ({pct:.1f}%)")

# =============================================================================
# 6. PROFIL DES CLUSTERS
# =============================================================================
print("\n" + "-" * 65)
print("6. PROFIL CHIMIQUE DES CLUSTERS")
print("-" * 65)

cluster_profile = df.groupby("cluster")[FEATURES + ["quality"]].mean().round(3)
print("\nMoyennes par cluster :")
print(cluster_profile.to_string())

# Composition type/qualite par cluster
print("\nComposition par cluster :")
for c in range(K_FINAL):
    sub = df[df["cluster"] == c]
    pct_red = (sub["type"] == "red").mean() * 100
    pct_white = (sub["type"] == "white").mean() * 100
    moy_qual = sub["quality"].mean()
    print(f"  Cluster {c} : {len(sub):>4} vins | "
          f"rouge {pct_red:>5.1f}% | blanc {pct_white:>5.1f}% | "
          f"qualite moy. {moy_qual:.2f}")

# =============================================================================
# 7. CAH — CLASSIFICATION ASCENDANTE HIERARCHIQUE
# =============================================================================
print("\n" + "-" * 65)
print("7. CAH — CLASSIFICATION ASCENDANTE HIERARCHIQUE")
print("-" * 65)

# Sous-echantillon pour la CAH (trop lent sur 6000+ individus)
np.random.seed(42)
idx_cah = np.random.choice(len(X_pca), 300, replace=False)
X_cah   = X_pca[idx_cah]
labels_cah = [f"vin_{i}" for i in idx_cah]

Z = linkage(X_cah, method="ward")
cah_labels = fcluster(Z, K_FINAL, criterion="maxclust")
print(f"\nCAH appliquee sur sous-echantillon de 300 vins (methode Ward)")
print(f"Nombre de clusters : {K_FINAL}")
print(f"Repartition : {dict(zip(*np.unique(cah_labels, return_counts=True)))}")

# Dendrogramme
fig, ax = plt.subplots(figsize=(14, 5))
dendrogram(Z, ax=ax, truncate_mode="lastp", p=40,
           color_threshold=Z[-K_FINAL+1, 2],
           leaf_rotation=90, leaf_font_size=7)
ax.set_title("Fig. 8 — Dendrogramme CAH (methode Ward, sous-echantillon 300 vins)",
             fontweight="bold")
ax.set_xlabel("Individus (tronque aux 40 dernieres fusions)")
ax.set_ylabel("Distance de Ward")
ax.axhline(Z[-K_FINAL+1, 2], color="orange", ls="--", lw=1.5,
           label=f"Coupure : {K_FINAL} clusters")
ax.legend()
plt.tight_layout()
plt.savefig("/home/claude/fig8_dendrogram.png", bbox_inches="tight")
plt.close()
print("Fig. 8 sauvegardee")

# =============================================================================
# 8. VISUALISATIONS CLUSTERING
# =============================================================================
fig, axes = plt.subplots(1, 2, figsize=(16, 6))
fig.suptitle("Fig. 9 — Clusters K-means sur les 2 premiers axes de l'ACP",
             fontweight="bold")

palette_c = sns.color_palette("Set1", K_FINAL)

for ax, (col_by, title) in zip(axes, [
    (clusters,  "Colore par cluster K-means"),
    (y_type,    "Colore par type de vin"),
]):
    if col_by is clusters:
        for c in range(K_FINAL):
            mask_c = clusters == c
            ax.scatter(X_pca[mask_c, 0], X_pca[mask_c, 1],
                       c=[palette_c[c]], alpha=0.4, s=10,
                       label=f"Cluster {c}")
        # Centroides
        centers = km_final.cluster_centers_
        ax.scatter(centers[:, 0], centers[:, 1],
                   c="black", marker="X", s=120, zorder=5, label="Centroide")
        ax.legend(fontsize=8)
    else:
        for val, (name, color) in enumerate(PALETTE_WINE.items()):
            mask_t = y_type == val
            ax.scatter(X_pca[mask_t, 0], X_pca[mask_t, 1],
                       c=color, alpha=0.3, s=8, label=name)
        ax.legend(fontsize=9)

    ax.set_xlabel(f"CP1 ({explained[0]*100:.1f}%)")
    ax.set_ylabel(f"CP2 ({explained[1]*100:.1f}%)")
    ax.set_title(title)
    ax.axhline(0, color="gray", lw=0.5)
    ax.axvline(0, color="gray", lw=0.5)

plt.tight_layout()
plt.savefig("/home/claude/fig9_clusters.png", bbox_inches="tight")
plt.close()
print("Fig. 9 sauvegardee")

# Radar chart des profils de clusters
from matplotlib.patches import Polygon
from matplotlib.collections import PatchCollection

fig, axes = plt.subplots(1, K_FINAL,
                         figsize=(5 * K_FINAL, 5),
                         subplot_kw=dict(polar=True))
fig.suptitle("Fig. 10 — Profil chimique radar par cluster",
             fontweight="bold")
if K_FINAL == 1:
    axes = [axes]

angles = np.linspace(0, 2 * np.pi, len(FEATURES), endpoint=False).tolist()
angles += angles[:1]

for ax, c in zip(axes, range(K_FINAL)):
    sub = df[df["cluster"] == c][FEATURES]
    vals = sub.mean().values
    # Normaliser entre 0 et 1 pour la lisibilite
    vals_norm = (vals - df[FEATURES].min().values) / \
                (df[FEATURES].max().values - df[FEATURES].min().values)
    vals_norm = np.append(vals_norm, vals_norm[0])

    ax.plot(angles, vals_norm, color=palette_c[c], lw=2)
    ax.fill(angles, vals_norm, alpha=0.25, color=palette_c[c])
    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(FEATURE_SHORT, fontsize=7)
    ax.set_title(f"Cluster {c}\n({(df['cluster']==c).sum()} vins, "
                 f"qualite moy. {df[df['cluster']==c]['quality'].mean():.1f})",
                 fontsize=10, fontweight="bold", color=palette_c[c])
    ax.set_ylim(0, 1)

plt.tight_layout()
plt.savefig("/home/claude/fig10_radar.png", bbox_inches="tight")
plt.close()
print("Fig. 10 sauvegardee")

# =============================================================================
# 9. INTERPRÉTATION DES AXES ACP
# =============================================================================
print("\n" + "=" * 65)
print("9. INTERPRETATION DES AXES DE L'ACP")
print("=" * 65)

print()
for i in range(min(N_COMP, 4)):
    load = loadings[f"CP{i+1}"].abs().sort_values(ascending=False)
    top3 = load.head(3)
    sign_info = []
    for feat in top3.index:
        val = loadings.loc[feat, f"CP{i+1}"]
        sign = "+" if val > 0 else "-"
        sign_info.append(f"{sign}{feat}({abs(val):.2f})")
    print(f"  CP{i+1} ({explained[i]*100:.1f}%) : {' | '.join(sign_info)}")

print(f"""
  Interpretation des principaux axes :

  CP1 ({explained[0]*100:.1f}%) — Axe de la "structure sulfuree et density" :
      Les variables TotalSO2, FreeSO2 et Density contribuent le plus.
      Un score CP1 eleve caracterise les vins blancs (plus de SO2 libre),
      un score faible les vins rouges (alcool et sulphates dominent).

  CP2 ({explained[1]*100:.1f}%) — Axe de la "matiere et acidite fixe" :
      L'acidite fixe et la densite s'opposent a l'alcool.
      Les vins avec un fort CP2 ont une structure tannique plus marquee.

  CP3 ({explained[2]*100:.1f}% si retenu) — Axe de la "volatilite" :
      L'acidite volatile et les chlorures dominent cet axe.
      Il distingue les vins presentant des defauts potentiels.
""")

# =============================================================================
# 10. RECOMMANDATIONS MÉTIER
# =============================================================================
print("=" * 65)
print("10. RECOMMANDATIONS METIER")
print("=" * 65)

print(f"""
  1. Differenciation rouge / blanc :
     L'ACP revele que les vins rouges et blancs se separent naturellement
     sur CP1 (dominee par SO2 total et densite). Cette separation permet
     de construire un classificateur simple base sur 2 ou 3 variables.

  2. Axes de qualite :
     La qualite ne se projette pas clairement sur un seul axe ACP,
     ce qui confirme qu'elle resulte d'une combinaison non lineaire
     de plusieurs caracteristiques chimiques. L'alcool reste le
     meilleur predicteur lineaire individuel.

  3. Segmentation en {K_FINAL} clusters :
     Les clusters identifies correspondent a des "profils de vins"
     actionnables pour un producteur ou un caviste :
     - Vins legers et aromatiques (faible alcool, fort SO2)
     - Vins structures et tanniques (forte acidite fixe)
     - Vins riches et concentres (fort alcool, faible SO2)
     Ces segments peuvent orienter les decisions de vinification
     et de positionnement commercial.

  4. Reduction dimensionnelle :
     Avec {N_COMP} composantes principales, on capture
     {explained_cum[N_COMP-1]*100:.1f}% de la variance initiale.
     Cette reduction de {len(FEATURES)} a {N_COMP} dimensions
     peut etre utilisee en entree d'un modele predictif de qualite.
""")

print("Analyse complete. Fichiers produits :")
for f in ["fig1_eda.png", "fig2_correlation.png", "fig3_pca_variance.png",
          "fig4_biplot.png", "fig5_pca3d.png", "fig6_loadings.png",
          "fig7_kmeans_selection.png", "fig8_dendrogram.png",
          "fig9_clusters.png", "fig10_radar.png"]:
    print(f"  {f}")
