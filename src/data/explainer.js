// Sidebar content per stage. Text may link deep-dive overlays with [[concept:ID|text]];
// `concepts: [...]` adds "Go deeper" chips. Concept ids are registered in src/concepts/index.js.
// Sidebar content per stage. Plain objects rendered as headings + paragraphs + facts.
// Model descriptions are drafts to check against the original OWL-ViT, SAM and CLIP papers.
export const EXPLAIN = {
  overview: {
    title: 'OK-Robot: Integrating Open-Knowledge Models for Robotics',
    body: [
      'Consider asking a robot to "move the mug to the sink" in a home it has never seen. This task, known as open-vocabulary mobile manipulation, requires the robot to identify an arbitrary object referred in everyday language, locate it, navigate to it, manipulate it (pick and place in this case). Training a single model for the entire task requires large amounts of robot data collected across many homes, and such data is scarce. Recent developments in vision-language modeling, grasping and navigation has shown tremendous success in the specific tasks. OK-Robot (NYU and AI at Meta, 2024) proposes a framework that glues these pretrained, off-the-shelf models without any additional training. Each model is already strong at its own task, and because the system is modular, any component can be replaced as better models become available.',
      'The process begins with a short scan of the home, recorded on an iPhone. Vision models detect the objects in each frame, segment them, and convert each one into an embedding vector that can be matched with text queries. These vectors are stored along with their 3D poses to form a semantic memory of the home. In addition, the scans are converted to a 3D representation (Voxels) and 2D representation (map) for path planning and nobstacle avoidance. When the user gives a command, the object\'s name is converted into an embedding vector in the same latent space and matched against the vectors in memory to locate the object. The robot then plans a path to it, grasps it, and repeats the loop to navigate and place the object in the destination.',
      'The paper evaluates the OK-Robot framework on the Hello Robot Stretch, a mobile manipulator with a telescoping arm and a two-fingered gripper. Across 171 pick-and-drop tasks in 10 real homes, it succeeded 58.5% of the time, nearly 1.8 times the best prior system, and 82.4% of the time in decluttered homes.',
      'The sections that follow walk through each stage in this simulation, from scanning a room to placing the object. Each section will explore the perception components in detail.',
      'Note: This demo does not run the real models. It simulates each one from the room\'s true contents plus noise.'
    ],
    // facts: [['Training', 'None (pre-trained / zero-shot)'], ['Success in 10 homes', '58.5%'], ['Success in tidied homes', '82.4%']],
  },
  build: {
    title: 'Build mode · Does it generalize?',
    body: [
      'OK-Robot is "zero-shot": none of its models were trained on your home. That is the claim worth testing here.',
      'Every object in this catalogue is one of the 200 ScanNet200 classes, the vocabulary OWL-ViT queries with. Structural classes like walls, floors and doors are left out.',
      'Ideas to try: hide a cup behind a box (occlusion), put two similar objects side by side (look-alikes), or squeeze a narrow gap between furniture (navigation). Then scan and give a command.',
      'Tap an item to place it, tap again to drop it. R or the Rotate button turns it. Tap a placed item to move, rotate or delete it.',
    ],
    facts: [['Classes in ScanNet200', '200'], ['Placeable here', '138']],
  },
  enter: {
    title: 'Setting up the room',
    body: [
      'To begin, choose the clutter level of the room. The slider in the profile card (bottom left) ranges from organized to very messy. The shuffle icon rearranges the objects without changing the level of clutter, and the house icon opens Build mode, where you can design the room yourself by adding and arranging the objects.',
      'Clutter level determines the performance of the OK-Robot framework. A cluttered home contains more look-alike objects, more objects hidden behind others, and more objects that are hard to reach. In the paper\'s experiments, decluttering reduced navigation errors from 15% to 4% and grasping errors from 25% to 13%, raising overall success from 58.5% to 82.4%.',
      'When you are ready, tap the red record button on the phone.'
    ],
  },
  scan: {
    title: 'Scanning the home',
    body: [
      'The robot does not explore a new home by itself. Instead, a person scans the home once by walking through it with an iPhone running the Record3D app, which takes under a minute per room.',
      'Record3D captures a 3D video. Each frame combines a colour image, a depth image from the phone\'s LiDAR sensor, and the phone\'s pose (position and orientation), as estimated by ARKit. Together these form a [[concept:depth|posed RGB-D frame]]. Because every pixel has a depth and every frame has a known pose, each pixel can later be placed at a specific point in the room. The phone in this demo displays the depth as a live heat map.',
      'The scan must cover the floor as well as the objects and the furniture they rest on. The robot plans its routes on a map built from this scan and treats any area the scan missed as impassable. The map is static, i.e. built once before deployment and not updated online, so a room that changes substantially must be scanned again.',
      'Once recording stops, the phone sends the frames and their poses to a workstation, which runs the vision models; the phone itself does no processing. The authors report that this processing takes under five minutes, and that the entire setup, from arriving in a new home to completing the first task, takes under ten. The following sections explain each processing step.',
    ],
    concepts: ['depth'],
    // facts: [['Keyframes used here', '24'], ['Image size here', '320 × 240'], ['Per frame', 'RGB + depth + pose'], ['Processing in the app', 'None']],
  },
  detect: {
    title: 'Object Detection',
    body: [
      'The first processing step is to find the objects in each frame. OK-Robot uses [[concept:owlvit|OWL-ViT]], an open-vocabulary detector from Google. OWL-ViT accepts text queries and searches the image for objects that match them.',
      'OWL-ViT is built on a [[concept:vit|Vision Transformer]], which divides an image into small patches. For each patch, the model predicts a bounding box and an embedding, and compares that embedding with the embedding of each text query. A strong match indicates that the patch likely contains the queried object.',
      'Because OWL-ViT needs a list of queries, OK-Robot supplies the 200 category names from ScanNet200, which cover most common household objects. Each detection consists of a box, a label and a confidence score.',
      'Detection is the first stage where clutter causes errors. Objects partly hidden behind others may be missed, and similar categories, such as "mug" and "cup", can be confused. Both problems become more frequent as clutter increases.',
    ],
    concepts: ['vit', 'owlvit'],
  },
  segment: {
    title: 'Object Segmentation',
    body: [
      'A bounding box gives only a rough idea of where an object is: a box around a mug also contains part of the counter behind it. For grasping and semantic memory, the robot\'s needs a tighter boundary of the object.',
      'OK-Robot refines each box with [[concept:sam|Segment Anything (SAM)]], a segmentation model from Meta. SAM is promptable: given a box or a point, it returns the precise outline of the object at that location. OK-Robot uses OWL-ViT\'s boxes as the prompts.',
      'The output is a mask, the set of pixels that belong to the object. All later stages use only these pixels for the corresponding object.',
    ],
    concepts: ['sam'],
  },
  embed: {
    title: 'Semantic Representation',
    body: [
      'To search its memory (built in the next section) with a natural language query of the object, the robot needs a way to compare images with text. [[concept:clip|CLIP]] (OpenAI), provides this mapping. It was trained on a very large collection of images paired with captions, and it maps both images and text into a shared vector space where matching pairs lie close together.',
      'Each detected object is passed through CLIP\'s image encoder, producing an embedding vector. When a command arrives later, its text is passed through CLIP\'s text encoder, and the dot product of the two vectors measures how well they match.',
      'This shared vector space is what makes the memory searchable in natural language. It also explains a common failure: objects with similar meanings, such as a mug and a cup, have similar vectors and are easily mistaken for each other. In this demo, the vectors are simulated and much shorter than real CLIP vectors.',
    ],
    concepts: ['clip'],
    // facts: [['Vector size here (simulated)', '48'], ['Real CLIP ViT-B', '512']],
  },
  voxel: {
    title: '3D Semantic Map',
    body: [
      'The next step combines the objects from every frame into a single 3D map. Every masked pixel has a depth and every frame has a known pose, so each pixel can be placed at a point in the room through [[concept:backproj|back-projection]]. The result is a point cloud in which every point carries the CLIP vector of the object it came from.',
      'The room is then divided into voxels as 5 cm cubes. Each voxel stores the average of the CLIP vectors that fall inside it, weighted by the detector\'s confidence, so that confident detections count for more than uncertain ones. The paper calls this map a VoxelMap.',
      'The VoxelMap is the robot\'s entire memory of the home. It is fixed once the scan is processed, so if an object is moved afterwards, the map still retains its old position.',
    ],
    concepts: ['backproj'],
    facts: [['Voxel size', '5 cm']],
  },
  obstacle: {
    title: '2D Navigation Map',
    body: [
      'While the VoxelMap records object locations, the navigation needs to answer a simpler question: where can the robot drive? To answer it, OK-Robot projects the map onto a 2D grid of 10 cm cells covering the floor.',
      'A cell is marked occupied if any voxels lie between the floor and a set ceiling height. A cell where the scan saw neither floor nor anything above it is marked unexplored. The robot treats both kinds of cell as impassable. Each occupied cell is then padded by 20 cm to account for the robot\'s size and turning radius. As a result, any path through the remaining free cells keeps the robot clear of furniture.',
      'The minimap shows this grid for the rest of the task.',
    ],
    concepts: [],
    facts: [['Grid cell', '10 cm'], ['Safety margin', '20 cm']],
  },
  command: {
    title: 'Querying the Semantic Map',
    body: [
      'In OK-Robot, a task is a single natural-language query of the form "pick up A (from B) and drop it on or in C", where A is the object, B is where it currently sits (optional), and C is where it should go. In this demo, A is shown in orange, B in blue and C in purple.',
      'The query text (A, B or C) is encoded with CLIP\'s text encoder, and its dot product is computed with the embedding stored in every voxel. The voxel with the highest score is taken as the most likely location of the object or location.',
      'When B is given, it helps distinguish between similar objects. OK-Robot interprets "A on B" as "A near B": it takes the ten highest-scoring voxels for A and the fifty highest for B, computes the distance between every A–B pair, and selects the A voxel from the closest pair. This is how it can pick out the mug on the table rather than the one by the sink.',
      'Since the 2D map is coarse, the result serves only as a navigation target. Hence, the robot uses this location to drive close to the object and then updates it with a on-board camera image for manipulation.',
      'In this demo, you can type or speak a command, or choose a suggestion, and the demo picks out A, B and C from your sentence. Before sending the command, check the pins on the map to see where the robot believes each object is.',
    ],
  },
  nav: {
    title: 'Navigating, grasping and placing',
    body: [
      'With a target location in hand, the robot first decides how to approach the object. The paper scores each free point with s = s₁ + 8s₂ + 8s₃ and picks the lowest score. s₁ is the distance to the object, which keeps the robot within reach. s₂ = 40 − min(distance, 40) penalises standing closer than 40cm, to leaves room for the robot base and gripper. s₃, the inverse distance to the nearest obstacle within 30cm, keeps the robot clear of furniture. Typically, the robot usually ends up about 40 cm from the object.',
      'The robot then plans a route to that point with [[concept:astar|A*]] on the 2D navigation map. On the minimap, pale cells were considered, darker cells were fully explored, and the bright line is the chosen path.',
      'On arrival, the robot stops relying on the map. It points its head camera at the object and captures a new RGB-D image. AnyGrasp, a pretrained grasping model, proposes grasps for everything in view, and LangSAM, which pairs a language query with SAM, keeps only the grasps on the requested object. Among these, the robot prefers grasps that are both confident and close to horizontal, because horizontal grasps tolerate calibration errors better than vertical or angled grasps. It approaches the object in progressively smaller steps, closes the gripper, and tucks the object against its body before driving on.',
      'Finally, the robot navigates to C the same way. It segments the drop location with LangSAM, estimates the height of the surface, and releases the object about 20 cm above it. This approach works for different kinds of drop locations including bins, sinks and bags as well as flat surfaces.',
      'These stages run in a fixed sequence, and none of them checks whether the previous one succeeded, i.e. open-loop execution. A failure at any stage therefore ends the task. In this demo, grasp scores are simulated, but the rules for choosing among them follow the paper.',
    ],
    concepts: ['astar'],
  },
  result: {
    title: 'Why a task succeeds or fails',
    body: [
      'Because each stage depends on the one before it, errors compound. The paper notes that even when every component succeeds more than 80% of the time, the complete task can succeed less than 60% of the time.',
      'In the paper\'s experiments, the three most common causes of failure were retrieving the wrong object from memory (9.3% of tasks), producing a grasp the robot could not execute reliably (8.0%), and hardware limitations such as calibration drift and limited reach (7.5%). Retrieval failures often depended on wording: a slightly different description of the same object could succeed where the original failed.',
      'To explore these effects, increase the clutter, or rearrange the room after scanning and choose to keep the old map. The robot will then look for objects where they used to be.',
    ],
  },
};
