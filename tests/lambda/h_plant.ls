// Plant presets by number, at full detail. STAGE, if set, is the bloom stage.
import trees: ~~.~~.plant.catalog
let IDS=split(sys.proc.self.env.IDS,",")
let STAGE=sys.proc.self.env.STAGE
fn mesh(b) => {positions:b.positions,normals:b.normals,colors:b.colors,uvs:b.uvs,indices:b.indices}
fn mat(m) => if (m==null) null else {*:m,maps:if (m.maps==null) null else {albedo:m.maps.albedo,normal:m.maps.normal,orm:m.maps.orm},mipmaps:null}
fn slim(m) => {id:m.id,method:m.method,bounds:m.bounds,leaves:m.leaves,
 structure:{detail:m.structure.detail,patchGrids:m.structure.patchGrids,produce:m.structure.produce,
   rigLinks:m.structure.rigLinks,lodGrids:m.structure.lodGrids,tipCaps:m.structure.tipCaps,
   leafFrames:m.structure.leafFrames,leafLinks:m.structure.leafLinks,organs:m.structure.organs},
 groups:[for (g in m.groups) {kind:g.kind,matrices:g.matrices,material:mat(g.material),mesh:mesh(g.mesh)}]}
pn main() {
 var out=[]
 for (id in IDS) {
  let plant=if (STAGE==null) {id:int(id)} else {id:int(id),bloomStage:int(STAGE)}
  out=[*out,slim(trees.generate({version:1,generator:"treegen",plant:plant})^)]
 }
 print(format(out,'json')^)
}
