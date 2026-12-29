## Recipes straight into a Godot 4 scene, while editing or in a running game:
##     var orc := Bloodrig.build({"preset": "orc"})
##     add_child(orc)
##     Bloodrig.player(orc).play("walk")
## The program `bloodrig` must be in the PATH, or name it in Bloodrig.program.
class_name Bloodrig

static var program := "bloodrig"
const LOOPS := ["idle", "walk", "run"]

## A recipe (a Dictionary, or the path of a .json file) as a node with skeleton, materials and movements; null when it is wrong.
static func build(recipe: Variant) -> Node3D:
	var from: String
	if recipe is Dictionary:
		from = OS.get_cache_dir().path_join("bloodrig_%d.json" % Time.get_ticks_usec())
		var file := FileAccess.open(from, FileAccess.WRITE)
		file.store_string(JSON.stringify(recipe))
		file.close()
	else:
		from = ProjectSettings.globalize_path(str(recipe))
	var to := OS.get_cache_dir().path_join("bloodrig_%d.glb" % Time.get_ticks_usec())
	var said := []
	var code := OS.execute(program, ["build", from, "--glb", to], said, true)
	if recipe is Dictionary:
		DirAccess.remove_absolute(from)
	if code != 0:
		push_error("bloodrig: %s" % ("not found: %s" % program if said.is_empty() or str(said[0]).is_empty() else str(said[0]).strip_edges()))
		return null
	var reader := GLTFDocument.new()
	var state := GLTFState.new()
	var fault := reader.append_from_file(to, state)
	DirAccess.remove_absolute(to)
	if fault != OK:
		push_error("bloodrig: Godot could not read the model (%s)" % error_string(fault))
		return null
	var made: Node3D = reader.generate_scene(state)
	var moves := player(made)
	if moves:
		for clip in LOOPS:
			if moves.has_animation(clip):
				moves.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
	return made

static func player(made: Node) -> AnimationPlayer:
	return made.find_child("AnimationPlayer", true, false)
