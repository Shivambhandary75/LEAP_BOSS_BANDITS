import joblib 
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import classification_report,recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

df=pd.read_csv("mastitis_synthetic_20k.csv")

y=df["mastitis_label"]

X= df.drop(columns=["record_id","scc_cells_per_ml","cmt_score","mastitis_status","mastitis_label","alert_level","other_condition"])
X=pd.get_dummies(X).astype(float)

X_train, X_test, y_train, y_test= train_test_split(X,y,test_size=0.2,stratify=y,random_state=42)
model = HistGradientBoostingClassifier(class_weight="balanced").fit(X_train,y_train)

proba = model.predict_proba(X_test)
flag= (1-proba[:,0])>0.35

print("ROC-AUC:",round(roc_auc_score(y_test,proba,multi_class="ovr"),3))
print("Recall at 0.35:",round(recall_score(y_test>0,flag),3))

print(classification_report(y_test,model.predict(X_test)))

cond =HistGradientBoostingClassifier(class_weight="balanced").fit(X,df["other_condition"])
joblib.dump({"model":model,"cond":cond,"cols":list(X.columns),"healthy":X[y==0].median(),"std":X.std()},"model.joblib")

print("saved model.joblib")
