// Static reference list. Each title is the link; URLs are not shown as text.
const REFS = [
  ['Liu, P., Orru, Y., Vakil, J., Paxton, C., Shafiullah, N. M. M., & Pinto, L. (2024).', 'OK-Robot: What Really Matters in Integrating Open-Knowledge Models for Robotics.', 'Robotics: Science and Systems (RSS).', 'https://arxiv.org/abs/2401.12202'],
  ['Dosovitskiy, A., Beyer, L., Kolesnikov, A., Weissenborn, D., Zhai, X., Unterthiner, T., Dehghani, M., Minderer, M., Heigold, G., Gelly, S., Uszkoreit, J., & Houlsby, N. (2021).', 'An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale.', 'ICLR.', 'https://arxiv.org/abs/2010.11929'],
  ['Minderer, M., Gritsenko, A., Stone, A., Neumann, M., Weissenborn, D., Dosovitskiy, A., Mahendran, A., Arnab, A., Dehghani, M., Shen, Z., Wang, X., Zhai, X., Kipf, T., & Houlsby, N. (2022).', 'Simple Open-Vocabulary Object Detection with Vision Transformers.', 'ECCV.', 'https://arxiv.org/abs/2205.06230'],
  ['Kirillov, A., Mintun, E., Ravi, N., Mao, H., Rolland, C., Gustafson, L., Xiao, T., Whitehead, S., Berg, A. C., Lo, W.-Y., Dollár, P., & Girshick, R. (2023).', 'Segment Anything.', 'ICCV.', 'https://arxiv.org/abs/2304.02643'],
  ['Radford, A., Kim, J. W., Hallacy, C., Ramesh, A., Goh, G., Agarwal, S., Sastry, G., Askell, A., Mishkin, P., Clark, J., Krueger, G., & Sutskever, I. (2021).', 'Learning Transferable Visual Models From Natural Language Supervision.', 'ICML.', 'https://arxiv.org/abs/2103.00020'],
  ['Rozenberszki, D., Litany, O., & Dai, A. (2022).', 'Language-Grounded Indoor 3D Semantic Segmentation in the Wild.', 'ECCV. (ScanNet200)', 'https://arxiv.org/abs/2204.07761'],
  ['Yenamandra, S., Ramachandran, A., Yadav, K., et al. (2023).', 'HomeRobot: Open-Vocabulary Mobile Manipulation.', 'CoRL. (VoxelMap)', 'https://arxiv.org/abs/2306.11565'],
  ['Fang, H.-S., Wang, C., Fang, H., Gou, M., Liu, J., Yan, H., Liu, W., Xie, Y., & Lu, C. (2023).', 'AnyGrasp: Robust and Efficient Grasp Perception in Spatial and Temporal Domains.', 'IEEE Transactions on Robotics.', 'https://arxiv.org/abs/2212.08333'],
  ['Medeiros, L. (2023).', 'Lang Segment Anything', '[Software]. GitHub.', 'https://github.com/luca-medeiros/lang-segment-anything'],
  ['Kemp, C. C., Edsinger, A., Clever, H. M., & Matulevich, B. (2022).', 'The Design of Stretch: A Compact, Lightweight Mobile Manipulator for Indoor Human Environments.', 'ICRA.', 'https://arxiv.org/abs/2109.10892'],
  ['Šimoník, M.', 'Record3D', '[iOS app].', 'https://record3d.app'],
  ['Apple.', 'ARKit', '[Software framework].', 'https://developer.apple.com/augmented-reality/arkit/'],
];

export default function References() {
  return (
    <ol className="refs">
      {REFS.map(([who, title, venue, href]) => (
        <li key={href}>{who} <a href={href} target="_blank" rel="noopener">{title}</a> {venue}</li>
      ))}
    </ol>
  );
}
