#!/usr/bin/env python3
"""Merge official ESCO and O*NET exports into FORSA's bilingual skill taxonomy."""
from __future__ import annotations
import argparse, csv, json, re, hashlib
from pathlib import Path
from collections import defaultdict

def norm(value):
    return re.sub(r"\s+", " ", str(value or "").strip()).casefold()

def read_rows(path: Path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        sample=f.read(4096); f.seek(0)
        delimiter="\t" if sample.count("\t")>sample.count(",") else ","
        return list(csv.DictReader(f,delimiter=delimiter))

def get(row,*names):
    index={re.sub(r"[^a-z0-9]","",str(k).casefold()):v for k,v in row.items() if k}
    for name in names:
        value=index.get(re.sub(r"[^a-z0-9]","",name.casefold()))
        if value not in (None,""): return str(value).strip()
    return ""

def labels(value):
    return [x.strip() for x in re.split(r"[|;]",value or "") if x.strip()]

def stable(prefix,raw):
    tail=re.sub(r"[^A-Za-z0-9._-]+","_",str(raw or "").rstrip("/").split("/")[-1]).strip("_")
    return prefix+":"+(tail or hashlib.sha1(str(raw).encode()).hexdigest()[:12])

def ensure_domain(tax,domain_id,en,ar):
    item=next((x for x in tax["domains"] if x["id"]==domain_id),None)
    if item is None:
        item={"id":domain_id,"name_en":en,"name_ar":ar,"description_en":en,"category_ids":[],"source_status":"official_import"}
        tax["domains"].append(item)
    return item

def ensure_category(tax,domain,cid,en,ar):
    item=next((x for x in tax["categories"] if x["id"]==cid),None)
    if item is None:
        item={"id":cid,"domain_id":domain["id"],"name_en":en,"name_ar":ar,"skill_ids":[]}
        tax["categories"].append(item);domain.setdefault("category_ids",[]).append(cid)
    return item

def merge_skill(tax,skills,record):
    current=skills.get(record["id"])
    if current:
        current["source_ids"]=current.get("source_ids",[])+[x for x in record.get("source_ids",[]) if x not in current.get("source_ids",[])]
        current["aliases"]=sorted(set(current.get("aliases",[])+record.get("aliases",[])),key=str.casefold)
        current.setdefault("translations",{}).update(record.get("translations",{}))
        if not current.get("name_en") and record.get("name_en"):current["name_en"]=record["name_en"]
        if not current.get("name_ar") and record.get("name_ar"):current["name_ar"]=record["name_ar"]
        return current
    skills[record["id"]]=record;tax["skills"].append(record);return record

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--taxonomy",default="data/forrsa_skill_taxonomy.json")
    ap.add_argument("--esco-dir",default="data/source_imports/esco")
    ap.add_argument("--onet-dir",default="data/source_imports/onet")
    ap.add_argument("--output",default="data/forrsa_skill_taxonomy.expanded.json")
    args=ap.parse_args()
    tax=json.loads(Path(args.taxonomy).read_text(encoding="utf-8"))
    tax.setdefault("metadata",{});tax.setdefault("source_relations_raw",[]);tax.setdefault("occupation_skill_links",[])
    skills={x["id"]:x for x in tax.get("skills",[])}
    relations={(x["source_skill_id"],x["target_skill_id"],x["relation_type"]):x for x in tax.get("relations",[])}
    roles={x["id"]:x for x in tax.get("role_profiles",[])}
    report=defaultdict(int)

    esco=Path(args.esco_dir);group_labels=defaultdict(dict)
    for file in sorted(esco.glob("skillGroups_*.csv")) if esco.exists() else []:
        lang=file.stem.split("_",1)[1]
        for row in read_rows(file):
            uri=get(row,"conceptUri","concept URI","uri");label=get(row,"preferredLabel","preferred label","label")
            if uri and label:group_labels[uri][lang]=label
    esco_domain=ensure_domain(tax,"esco_professional_skills","ESCO Professional Skills","مهارات ESCO المهنية")
    group_to_category={}
    for uri,translation in group_labels.items():
        cid=stable("esco-group",uri);group_to_category[uri]=cid
        ensure_category(tax,esco_domain,cid,translation.get("en") or next(iter(translation.values())),translation.get("ar"))
    esco_default=ensure_category(tax,esco_domain,"esco.unclassified","Other ESCO skills","مهارات ESCO أخرى")
    esco_uri_to_skill={}
    for file in sorted(esco.glob("skills_*.csv")) if esco.exists() else []:
        lang=file.stem.split("_",1)[1]
        for row in read_rows(file):
            uri=get(row,"conceptUri","concept URI","uri");label=get(row,"preferredLabel","preferred label","label")
            if not uri or not label:continue
            sid=stable("esco",uri);esco_uri_to_skill[uri]=sid
            record=skills.get(sid) or {"id":sid,"name_en":None,"name_ar":None,"translations":{},"aliases":[],
                "category_id":esco_default["id"],"domain_id":esco_domain["id"],"concept_type":"skill",
                "source_status":"official_import","source_ids":[],"tags":["esco","official_import"],"active":True}
            record.setdefault("translations",{})[lang]=label
            if lang=="en":record["name_en"]=label
            if lang=="ar":record["name_ar"]=label
            record["aliases"]=sorted(set(record.get("aliases",[])+labels(get(row,"altLabels","alternative labels"))),key=str.casefold)
            ref={"source":"ESCO","uri":uri,"language":lang,"version":"1.2.1"}
            if ref not in record["source_ids"]:record["source_ids"].append(ref)
            record.setdefault("source_metadata",{})["description"]=get(row,"description")
            merge_skill(tax,skills,record);report["esco_skill_language_rows"]+=1
    for file in sorted(esco.glob("broaderRelationsSkillPillar*.csv")) if esco.exists() else []:
        for row in read_rows(file):
            child=get(row,"conceptUri","childUri","child URI","uri");parent=get(row,"broaderUri","broader URI","parentUri","parent URI")
            if not child or not parent:continue
            tax["source_relations_raw"].append({"source":"ESCO","relation_type":"broader","source_uri":child,"target_uri":parent})
            sid=esco_uri_to_skill.get(child);cid=group_to_category.get(parent)
            if sid and cid:
                skills[sid]["category_id"]=cid
                next(c for c in tax["categories"] if c["id"]==cid)["skill_ids"].append(sid)
            report["esco_hierarchy_rows"]+=1

    occupation_uri_to_role={}
    for file in sorted(esco.glob("occupations_*.csv")) if esco.exists() else []:
        lang=file.stem.split("_",1)[1]
        for row in read_rows(file):
            uri=get(row,"conceptUri","concept URI","uri");label=get(row,"preferredLabel","preferred label","label")
            if not uri or not label:continue
            rid=stable("esco-occupation",uri);occupation_uri_to_role[uri]=rid
            role=roles.setdefault(rid,{"id":rid,"name_en":None,"name_ar":None,"skill_ids":[],"source":"ESCO"})
            if lang=="en":role["name_en"]=label
            if lang=="ar":role["name_ar"]=label
            report["esco_occupation_language_rows"]+=1
    for file in sorted(esco.glob("occupationSkillRelations*.csv")) if esco.exists() else []:
        for row in read_rows(file):
            occ=get(row,"occupationUri","occupation URI","occupation");skill=get(row,"skillUri","skill URI","skill")
            rid=occupation_uri_to_role.get(occ);sid=esco_uri_to_skill.get(skill)
            if rid and sid:roles[rid]["skill_ids"].append(sid);report["esco_occupation_skill_links"]+=1
    for file in sorted(esco.glob("skillSkillRelations*.csv")) if esco.exists() else []:
        for row in read_rows(file):
            src=get(row,"originalSkillUri","sourceUri","source URI","conceptUri")
            dst=get(row,"relatedSkillUri","targetUri","related URI","relatedSkill")
            typ=get(row,"relationType","relation type","type") or "related"
            a=esco_uri_to_skill.get(src);b=esco_uri_to_skill.get(dst)
            if not a or not b or a==b:continue
            relations[(a,b,"related_to")]={"source_skill_id":a,"target_skill_id":b,"relation_type":"related_to",
                "weight":0.68,"source":"ESCO","reviewed":False,"source_relation_type":typ}
            report["esco_skill_relations"]+=1

    onet=Path(args.onet_dir);onet_domain=ensure_domain(tax,"onet_professional_descriptors","O*NET Professional Descriptors","مؤشرات O*NET المهنية")
    roles_by_code={}
    occupation_file=onet/"Occupation Data.txt"
    if occupation_file.exists():
        for row in read_rows(occupation_file):
            code=get(row,"O*NET-SOC Code","O*NET SOC Code","Occupation Code");title=get(row,"Title","Occupation Title")
            if not code or not title:continue
            rid="onet-occupation:"+code
            roles.setdefault(rid,{"id":rid,"name_en":title,"name_ar":None,"skill_ids":[],"source":"O*NET 31.0"})
            roles_by_code[code]=rid;report["onet_occupations"]+=1

    descriptors=[
        ("Skills.txt","skill","onet.skills","Skills","المهارات"),
        ("Essential Skills.txt","essential_skill","onet.essential_skills","Essential Skills","المهارات الأساسية"),
        ("Transferable Skills.txt","transferable_skill","onet.transferable_skills","Transferable Skills","المهارات القابلة للنقل"),
        ("Knowledge.txt","knowledge","onet.knowledge","Knowledge","المعارف"),
        ("Abilities.txt","ability","onet.abilities","Abilities","القدرات")
    ]
    for filename,kind,cid,cat_en,cat_ar in descriptors:
        file=onet/filename
        if not file.exists():continue
        category=ensure_category(tax,onet_domain,cid,cat_en,cat_ar)
        for row in read_rows(file):
            element_id=get(row,"Element ID","ElementID");name=get(row,"Element Name","ElementName")
            if not element_id or not name:continue
            sid="onet:"+kind+":"+element_id
            record=skills.get(sid) or {"id":sid,"name_en":name,"name_ar":None,"aliases":[],
                "category_id":cid,"domain_id":onet_domain["id"],"concept_type":"knowledge" if kind=="knowledge" else ("ability" if kind=="ability" else "skill"),
                "source_status":"official_import","source_ids":[{"source":"O*NET 31.0","element_id":element_id,"file":filename}],
                "tags":["onet","official_import"],"active":True}
            merge_skill(tax,skills,record);category["skill_ids"].append(sid)
            code=get(row,"O*NET-SOC Code","O*NET SOC Code","Occupation Code");rid=roles_by_code.get(code)
            if rid:roles[rid]["skill_ids"].append(sid)
            report["onet_descriptor_rows"]+=1

    for filename in ["Technology Skills.txt","Software Skills.txt"]:
        file=onet/filename
        if not file.exists():continue
        category=ensure_category(tax,onet_domain,"onet.technology_tools","Technology & Software Tools","الأدوات والتقنيات البرمجية")
        for row in read_rows(file):
            name=get(row,"Example","Technology Skill","Commodity Title","Software Skill");code=get(row,"Commodity Code")
            if not name:continue
            sid="onet-tool:"+(code or hashlib.sha1(norm(name).encode()).hexdigest()[:16])
            record=skills.get(sid) or {"id":sid,"name_en":name,"name_ar":None,"aliases":[],"category_id":category["id"],
                "domain_id":onet_domain["id"],"concept_type":"tool","source_status":"official_import",
                "source_ids":[{"source":"O*NET 31.0","file":filename,"commodity_code":code}],
                "tags":["onet","technology_tool"],"active":True}
            merge_skill(tax,skills,record);category["skill_ids"].append(sid)
            rid=roles_by_code.get(get(row,"O*NET-SOC Code","O*NET SOC Code","Occupation Code"))
            if rid:roles[rid]["skill_ids"].append(sid)
            report["onet_technology_examples"]+=1

    for category in tax["categories"]:category["skill_ids"]=sorted(set(category.get("skill_ids",[])))
    for role in roles.values():role["skill_ids"]=sorted(set(x for x in role.get("skill_ids",[]) if x in skills))
    tax["role_profiles"]=list(roles.values());tax["relations"]=list(relations.values())
    tax["metadata"]["official_import"]={"esco_version":"1.2.1","onet_version":"31.0","report":dict(report)}
    tax["metadata"]["counts"]={"domains":len(tax["domains"]),"categories":len(tax["categories"]),
        "curated_and_official_skills":len(tax["skills"]),"relations":len(tax["relations"]),"role_profiles":len(tax["role_profiles"])}
    output=Path(args.output);output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(tax,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"output":str(output),"counts":tax["metadata"]["counts"],"report":dict(report)},ensure_ascii=False,indent=2))

if __name__=="__main__":main()
