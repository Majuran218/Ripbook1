<?php
require_once '../config.php';
require_once '../../includes/Task.php';

// Get posted data
$data = json_decode(file_get_contents("php://input"));

// Validate required fields
if(!empty($data->user_id) && !empty($data->title)) {
    $task = new Task();
    
    $task->user_id = $data->user_id;
    $task->title = $data->title;
    $task->description = $data->description ?? '';
    $task->status = $data->status ?? 'pending';
    $task->priority = $data->priority ?? 'medium';
    $task->due_date = $data->due_date ?? null;
    
    if($task->create()) {
        http_response_code(201);
        echo json_encode([
            "message" => "Task created successfully.",
            "task_id" => $task->conn->lastInsertId()
        ]);
    } else {
        http_response_code(503);
        echo json_encode(["message" => "Unable to create task."]);
    }
} else {
    http_response_code(400);
    echo json_encode(["message" => "Unable to create task. Data is incomplete."]);
}
?>